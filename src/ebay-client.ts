import { Buffer } from 'node:buffer';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as waitFor } from 'node:timers/promises';

import {
  createCodeExchangeRequest,
  createSavedToken,
  createTokenRequest,
  pickRefreshToken,
  type SavedToken,
  type TokenKind,
} from './ebay-access-token.js';
import {
  createSignatureHeaders,
  type SignatureHeaders,
} from './ebay-signature.js';
import {
  type EbayCredentials,
  readDownloadFolder,
  type SigningKey,
} from './environment.js';
import { readUploadFile, type UploadFileLimits } from './upload-file.js';

const TOKEN_PATH = '/identity/v1/oauth2/token';

/** How many times to send one call when eBay answers 429 Too Many Requests. */
const MOST_TRIES = 3;
/** A longer Retry-After fails at once instead of holding the tool call. */
const LONGEST_RETRY_WAIT_SECONDS = 10;

type QueryField = string | number | boolean | undefined;

export interface EbayRequest {
  method: string;
  path: string;
  tokenKind: TokenKind;
  host?: string;
  query?: Record<string, QueryField>;
  document?: unknown;
  extraHeaders?: Record<string, string>;
}

export interface FileUpload {
  filePath: string;
  /** The multipart field that holds the file, or null to send the raw bytes. */
  formFieldName: string | null;
  formFields?: Record<string, string>;
  uploadLimits: UploadFileLimits;
}

async function fetchEbayReply(
  url: URL,
  fetchSettings: RequestInit,
  callName: string,
): Promise<Response> {
  let ebayReply: Response;

  try {
    ebayReply = await fetch(url, fetchSettings);
  } catch (error) {
    throw new Error(`eBay request failed for ${callName}`, { cause: error });
  }

  return ebayReply;
}

/** Returns the reply when eBay accepted the call, and throws eBay's reason when not. */
async function rejectFailedReply(
  ebayReply: Response,
  callName: string,
): Promise<Response> {
  if (!ebayReply.ok) {
    const failureReason = await ebayReply.text();
    throw new Error(
      `eBay returned ${ebayReply.status} for ${callName}: ${failureReason}`,
    );
  }

  return ebayReply;
}

async function readEbayDocument(
  ebayReply: Response,
  callName: string,
): Promise<unknown> {
  const serializedReply = await ebayReply.text();
  const isEmptyReply = serializedReply == '';

  if (isEmptyReply) {
    return null;
  }

  try {
    return JSON.parse(serializedReply) as unknown;
  } catch (error) {
    throw new Error(`eBay returned unreadable JSON for ${callName}`, {
      cause: error,
    });
  }
}

function addQueryFields(url: URL, query: Record<string, QueryField>): void {
  for (const [fieldName, fieldSetting] of Object.entries(query)) {
    const isFieldGiven = fieldSetting != null;

    if (isFieldGiven) {
      url.searchParams.set(fieldName, String(fieldSetting));
    }
  }
}

/** Seconds to wait before trying a 429 call again, or null to stop trying. */
function pickRetryWaitSeconds(
  ebayReply: Response,
  tryNumber: number,
): number | null {
  const isRateLimited = ebayReply.status == 429;
  const hasTriesLeft = tryNumber < MOST_TRIES;

  if (!isRateLimited || !hasTriesLeft) {
    return null;
  }

  // Wait 1 second after the first try and 2 after the second, unless eBay says how long.
  let waitSeconds = 2 ** (tryNumber - 1);
  const retryAfter = ebayReply.headers.get('retry-after') ?? '';
  const retryAfterSeconds = Number(retryAfter);
  // Retry-After may also be a date; only a whole number of seconds is used.
  const hasRetryAfterSeconds =
    retryAfter.trim() != '' &&
    Number.isInteger(retryAfterSeconds) &&
    retryAfterSeconds >= 0;

  if (hasRetryAfterSeconds) {
    waitSeconds = retryAfterSeconds;
  }

  const isWaitTooLong = waitSeconds > LONGEST_RETRY_WAIT_SECONDS;

  if (isWaitTooLong) {
    return null;
  }

  return waitSeconds;
}

/** Picks the name in a header such as: attachment; filename="report.tsv" */
function pickDownloadFileName(
  ebayReply: Response,
  fallbackFileName: string,
): string {
  const disposition = ebayReply.headers.get('content-disposition') ?? '';
  const fileNamePart = disposition
    .split(';')
    .map(function trimPart(part) {
      return part.trim();
    })
    .find(function isFileNamePart(part) {
      return part.toLowerCase().startsWith('filename=');
    });
  const hasFileNamePart = fileNamePart != null;

  if (!hasFileNamePart) {
    return fallbackFileName;
  }

  const suggestedFileName = fileNamePart
    .slice('filename='.length)
    .replaceAll('"', '')
    .trim();
  const hasSuggestedFileName = suggestedFileName != '';

  if (hasSuggestedFileName) {
    return suggestedFileName;
  }

  return fallbackFileName;
}

export class EbayClient {
  private readonly savedTokens = new Map<TokenKind, SavedToken>();
  private readonly credentials: EbayCredentials;
  private readonly signingKey: SigningKey | null;
  private readonly currentTimeMilliseconds: () => number;

  constructor(
    credentials: EbayCredentials,
    signingKey: SigningKey | null = null,
    currentTimeMilliseconds: () => number = Date.now,
  ) {
    this.credentials = credentials;
    this.signingKey = signingKey;
    this.currentTimeMilliseconds = currentTimeMilliseconds;
  }

  isSandbox(): boolean {
    const isSandboxSite = this.credentials.site == 'sandbox';
    return isSandboxSite;
  }

  async sendRequest(ebayRequest: EbayRequest): Promise<unknown> {
    let requestBytes: Uint8Array<ArrayBuffer> | null = null;
    const mediaTypeHeaders: Record<string, string> = {};
    const hasDocument = ebayRequest.document != null;

    if (hasDocument) {
      requestBytes = Buffer.from(JSON.stringify(ebayRequest.document));
      mediaTypeHeaders['Content-Type'] = 'application/json';
    }

    const ebayReply = await this.sendSignedRequest(
      ebayRequest,
      mediaTypeHeaders,
      requestBytes,
    );
    return readEbayDocument(ebayReply, ebayRequest.path);
  }

  /** Sends a local file and returns eBay's JSON, or the Location of what it created. */
  async uploadFile(
    ebayRequest: EbayRequest,
    fileUpload: FileUpload,
  ): Promise<unknown> {
    const fileBytes = await readUploadFile(
      fileUpload.filePath,
      fileUpload.uploadLimits,
    );
    let requestBytes: Uint8Array<ArrayBuffer> = fileBytes;
    let mediaType = 'application/octet-stream';
    const { formFieldName } = fileUpload;
    const isMultipart = formFieldName != null;

    if (isMultipart) {
      const uploadForm = new FormData();

      for (const [fieldName, formFieldSetting] of Object.entries(
        fileUpload.formFields ?? {},
      )) {
        uploadForm.set(fieldName, formFieldSetting);
      }

      const fileName = path.basename(fileUpload.filePath);
      uploadForm.set(formFieldName, new Blob([fileBytes]), fileName);

      // Response turns the form into bytes and picks the multipart boundary.
      const encodedForm = new Response(uploadForm);
      requestBytes = new Uint8Array(await encodedForm.arrayBuffer());
      mediaType = encodedForm.headers.get('content-type') ?? mediaType;
    }

    const ebayReply = await this.sendSignedRequest(
      ebayRequest,
      { 'Content-Type': mediaType },
      requestBytes,
    );
    const ebayDocument = await readEbayDocument(ebayReply, ebayRequest.path);
    const createdLocation = ebayReply.headers.get('location');
    const hasOnlyLocation = ebayDocument == null && createdLocation != null;

    if (hasOnlyLocation) {
      return { location: createdLocation };
    }

    return ebayDocument;
  }

  /** Saves eBay's file in EBAY_DOWNLOAD_FOLDER and returns where it went. */
  async downloadFile(
    ebayRequest: EbayRequest,
    fallbackFileName: string,
  ): Promise<string> {
    const downloadFolder = readDownloadFolder();
    const isDownloadFolderMissing = downloadFolder == null;

    if (isDownloadFolderMissing) {
      throw new Error('EBAY_DOWNLOAD_FOLDER is missing');
    }

    const ebayReply = await this.sendSignedRequest(
      ebayRequest,
      { Accept: '*/*' },
      null,
    );
    // basename keeps a hostile name such as ../../x inside the folder.
    const fileName = path.basename(
      pickDownloadFileName(ebayReply, fallbackFileName),
    );
    const filePath = path.resolve(downloadFolder, fileName);
    const fileBytes = new Uint8Array(await ebayReply.arrayBuffer());

    await mkdir(downloadFolder, { recursive: true });
    await writeFile(filePath, fileBytes);
    return filePath;
  }

  /** Trades the code from eBay's sign-in page for a long-lived refresh token. */
  async exchangeAuthorizationCode(
    authorizationCode: string,
    ruName: string,
  ): Promise<string> {
    const tokenUrl = this.createEndpointUrl('api', TOKEN_PATH);
    const tokenRequest = createCodeExchangeRequest(
      this.credentials,
      authorizationCode,
      ruName,
    );
    const ebayReply = await rejectFailedReply(
      await fetchEbayReply(tokenUrl, tokenRequest, 'the sign-in code exchange'),
      'the sign-in code exchange',
    );
    const tokenReply = await readEbayDocument(ebayReply, TOKEN_PATH);
    return pickRefreshToken(tokenReply);
  }

  /** Sends the call, and tries again after a short wait when eBay answers 429. */
  private async sendSignedRequest(
    ebayRequest: EbayRequest,
    mediaTypeHeaders: Record<string, string>,
    requestBytes: Uint8Array<ArrayBuffer> | null,
  ): Promise<Response> {
    const accessToken = await this.getAccessToken(ebayRequest.tokenKind);

    for (let tryNumber = 1; ; tryNumber += 1) {
      // Each try is signed again, because the signature holds the time it was made.
      // biome-ignore lint/performance/noAwaitInLoops: each try must wait for the one before it.
      const ebayReply = await this.fetchSignedReply(
        ebayRequest,
        accessToken,
        mediaTypeHeaders,
        requestBytes,
      );
      const retryWaitSeconds = pickRetryWaitSeconds(ebayReply, tryNumber);
      const isTryingAgain = retryWaitSeconds != null;

      if (!isTryingAgain) {
        return rejectFailedReply(ebayReply, ebayRequest.path);
      }

      await ebayReply.body?.cancel();
      await waitFor(retryWaitSeconds * 1000);
    }
  }

  private fetchSignedReply(
    ebayRequest: EbayRequest,
    accessToken: string,
    mediaTypeHeaders: Record<string, string>,
    requestBytes: Uint8Array<ArrayBuffer> | null,
  ): Promise<Response> {
    const url = this.createEndpointUrl(
      ebayRequest.host ?? 'api',
      ebayRequest.path,
    );
    const { query } = ebayRequest;
    const hasQuery = query != null;

    if (hasQuery) {
      addQueryFields(url, query);
    }

    let signatureHeaders: SignatureHeaders | null = null;
    const hasSigningKey = this.signingKey != null;

    if (hasSigningKey) {
      signatureHeaders = createSignatureHeaders(
        this.signingKey,
        { method: ebayRequest.method, url, requestBytes },
        Math.floor(this.currentTimeMilliseconds() / 1000),
      );
    }

    const headers = new Headers({
      Accept: 'application/json',
      'Accept-Language': this.credentials.contentLanguage,
      Authorization: `Bearer ${accessToken}`,
      'Content-Language': this.credentials.contentLanguage,
      'X-EBAY-C-MARKETPLACE-ID': this.credentials.marketplaceId,
      ...mediaTypeHeaders,
      ...ebayRequest.extraHeaders,
      ...signatureHeaders,
    });
    const fetchSettings: RequestInit = { method: ebayRequest.method, headers };
    const hasRequestBytes = requestBytes != null;

    if (hasRequestBytes) {
      fetchSettings.body = requestBytes;
    }

    return fetchEbayReply(url, fetchSettings, ebayRequest.path);
  }

  private createEndpointUrl(host: string, endpointPath: string): URL {
    if (this.isSandbox()) {
      return new URL(`https://${host}.sandbox.ebay.com${endpointPath}`);
    }

    return new URL(`https://${host}.ebay.com${endpointPath}`);
  }

  private async getAccessToken(tokenKind: TokenKind): Promise<string> {
    const savedToken = this.savedTokens.get(tokenKind);
    const isSavedTokenFresh =
      savedToken != null &&
      this.currentTimeMilliseconds() < savedToken.expiresAtMilliseconds;

    if (isSavedTokenFresh) {
      return savedToken.accessToken;
    }

    const tokenUrl = this.createEndpointUrl('api', TOKEN_PATH);
    const ebayReply = await rejectFailedReply(
      await fetchEbayReply(
        tokenUrl,
        createTokenRequest(this.credentials, tokenKind),
        'the token request',
      ),
      'the token request',
    );
    const tokenReply = await readEbayDocument(ebayReply, 'the token request');
    const freshToken = createSavedToken(
      tokenReply,
      this.currentTimeMilliseconds(),
    );

    this.savedTokens.set(tokenKind, freshToken);
    return freshToken.accessToken;
  }
}
