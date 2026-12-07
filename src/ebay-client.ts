import { Buffer } from 'node:buffer';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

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

const TOKEN_PATH = '/identity/v1/oauth2/token';

// Matches the file name in: attachment; filename="report.tsv"
const FILE_NAME_PATTERN = /filename="?([^";]+)"?/i;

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

function pickDownloadFileName(
  ebayReply: Response,
  fallbackFileName: string,
): string {
  const disposition = ebayReply.headers.get('content-disposition') ?? '';
  const suggestedFileName = FILE_NAME_PATTERN.exec(disposition)?.[1];
  const hasSuggestedFileName = suggestedFileName != null;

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
    const fileBytes = await readFile(fileUpload.filePath);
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
    const ebayReply = await fetchEbayReply(
      tokenUrl,
      tokenRequest,
      'the sign-in code exchange',
    );
    const tokenReply = await readEbayDocument(ebayReply, TOKEN_PATH);
    return pickRefreshToken(tokenReply);
  }

  private async sendSignedRequest(
    ebayRequest: EbayRequest,
    mediaTypeHeaders: Record<string, string>,
    requestBytes: Uint8Array<ArrayBuffer> | null,
  ): Promise<Response> {
    const accessToken = await this.getAccessToken(ebayRequest.tokenKind);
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
    const ebayReply = await fetchEbayReply(
      tokenUrl,
      createTokenRequest(this.credentials, tokenKind),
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
