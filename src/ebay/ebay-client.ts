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
} from '../environment.js';
import {
  CALL_TIMEOUT_MILLISECONDS,
  FILE_TRANSFER_TIMEOUT_MILLISECONDS,
  fetchEbayReply,
  fetchTokenReply,
  loadReplyBytes,
  loadReplyString,
  MOST_DOCUMENT_BYTES,
  MOST_DOWNLOAD_BYTES,
  parseReplyDocument,
  pickDownloadFileName,
  pickRetryWaitSeconds,
  requireSuccessfulReply,
} from './ebay-reply.js';
import { createEbayUrl, type QueryField } from './ebay-url.js';
import {
  createTradingHeaders,
  createTradingRequestXml,
  pickTradingReply,
  TRADING_PATH,
  type TradingReplyFields,
} from './trading-call.js';
import {
  loadAllowedUploadFile,
  type UploadFileLimits,
} from './allowed-upload-file.js';

const TOKEN_PATH = '/identity/v1/oauth2/token';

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

/** One signed try of a call, ready for fetch. */
interface SignedEbayCall {
  url: URL;
  fetchSettings: RequestInit;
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

    const ebayReply = await this.fetchReplyWithRetry(
      ebayRequest,
      mediaTypeHeaders,
      requestBytes,
      CALL_TIMEOUT_MILLISECONDS,
    );
    return parseReplyDocument(ebayReply, ebayRequest.path);
  }

  /** Sends one Trading API call as XML for the signed-in seller and returns eBay's reply fields. */
  async sendTradingCall(
    callName: string,
    requestFields: Record<string, unknown>,
  ): Promise<TradingReplyFields> {
    const accessToken = await this.getAccessToken('user');
    const tradingRequest: EbayRequest = {
      method: 'POST',
      path: TRADING_PATH,
      tokenKind: 'user',
      extraHeaders: createTradingHeaders(
        callName,
        this.credentials.marketplaceId,
        accessToken,
      ),
    };
    const requestBytes = Buffer.from(
      createTradingRequestXml(callName, requestFields),
    );

    const ebayReply = await this.fetchReplyWithRetry(
      tradingRequest,
      {},
      requestBytes,
      CALL_TIMEOUT_MILLISECONDS,
    );
    const replyXml = await loadReplyString(
      ebayReply,
      MOST_DOCUMENT_BYTES,
      callName,
    );
    return pickTradingReply(callName, replyXml);
  }

  /** Sends a local file and returns eBay's JSON, or the Location of what it created. */
  async uploadFile(
    ebayRequest: EbayRequest,
    fileUpload: FileUpload,
  ): Promise<unknown> {
    const fileBytes = await loadAllowedUploadFile(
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

    const ebayReply = await this.fetchReplyWithRetry(
      ebayRequest,
      { 'Content-Type': mediaType },
      requestBytes,
      FILE_TRANSFER_TIMEOUT_MILLISECONDS,
    );
    const ebayDocument = await parseReplyDocument(ebayReply, ebayRequest.path);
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

    const ebayReply = await this.fetchReplyWithRetry(
      ebayRequest,
      { Accept: '*/*' },
      null,
      FILE_TRANSFER_TIMEOUT_MILLISECONDS,
    );
    // basename keeps a hostile name such as ../../x inside the folder.
    const fileName = path.basename(
      pickDownloadFileName(ebayReply, fallbackFileName),
    );
    const filePath = path.resolve(downloadFolder, fileName);
    const fileBytes = await loadReplyBytes(
      ebayReply,
      MOST_DOWNLOAD_BYTES,
      ebayRequest.path,
    );

    await mkdir(downloadFolder, { recursive: true });
    await writeFile(filePath, fileBytes);
    return filePath;
  }

  /** Trades the code from eBay's sign-in page for a long-lived refresh token. */
  async exchangeAuthorizationCode(
    authorizationCode: string,
    ruName: string,
  ): Promise<string> {
    const tokenUrl = createEbayUrl(this.credentials.site, 'api', TOKEN_PATH);
    const tokenRequest = createCodeExchangeRequest(
      this.credentials,
      authorizationCode,
      ruName,
    );
    const tokenReply = await fetchTokenReply(
      tokenUrl,
      tokenRequest,
      'the sign-in code exchange',
    );
    return pickRefreshToken(tokenReply);
  }

  /** Sends the call, and tries again after a short wait when eBay answers 429. */
  private async fetchReplyWithRetry(
    ebayRequest: EbayRequest,
    mediaTypeHeaders: Record<string, string>,
    requestBytes: Uint8Array<ArrayBuffer> | null,
    timeoutMilliseconds: number,
  ): Promise<Response> {
    const accessToken = await this.getAccessToken(ebayRequest.tokenKind);

    for (let tryNumber = 1; ; tryNumber += 1) {
      // Each try is signed again, because the signature holds the time it was made.
      const signedCall = this.createSignedCall(
        ebayRequest,
        accessToken,
        mediaTypeHeaders,
        requestBytes,
      );
      // biome-ignore lint/performance/noAwaitInLoops: each try must wait for the one before it.
      const ebayReply = await fetchEbayReply(
        signedCall.url,
        signedCall.fetchSettings,
        ebayRequest.path,
        timeoutMilliseconds,
      );
      const retryWaitSeconds = pickRetryWaitSeconds(ebayReply, tryNumber);
      const isTryingAgain = retryWaitSeconds != null;

      if (!isTryingAgain) {
        return requireSuccessfulReply(ebayReply, ebayRequest.path);
      }

      await ebayReply.body?.cancel();
      await waitFor(retryWaitSeconds * 1000);
    }
  }

  /** Builds one signed try of the call: where it goes and what fetch sends. */
  private createSignedCall(
    ebayRequest: EbayRequest,
    accessToken: string,
    mediaTypeHeaders: Record<string, string>,
    requestBytes: Uint8Array<ArrayBuffer> | null,
  ): SignedEbayCall {
    const url = createEbayUrl(
      this.credentials.site,
      ebayRequest.host ?? 'api',
      ebayRequest.path,
      ebayRequest.query,
    );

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

    return { url, fetchSettings };
  }

  private async getAccessToken(tokenKind: TokenKind): Promise<string> {
    const savedToken = this.savedTokens.get(tokenKind);
    const isSavedTokenFresh =
      savedToken != null &&
      this.currentTimeMilliseconds() < savedToken.expiresAtMilliseconds;

    if (isSavedTokenFresh) {
      return savedToken.accessToken;
    }

    const tokenUrl = createEbayUrl(this.credentials.site, 'api', TOKEN_PATH);
    const tokenReply = await fetchTokenReply(
      tokenUrl,
      createTokenRequest(this.credentials, tokenKind),
      'the token request',
    );
    const freshToken = createSavedToken(
      tokenReply,
      this.currentTimeMilliseconds(),
    );

    this.savedTokens.set(tokenKind, freshToken);
    return freshToken.accessToken;
  }
}
