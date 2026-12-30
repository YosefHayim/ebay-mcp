import { Buffer } from 'node:buffer';
import { setTimeout as waitFor } from 'node:timers/promises';

import {
  type EbayCredentials,
  readDownloadFolder,
  type SigningKey,
} from '../environment.js';
import {
  createCodeExchangeRequest,
  createSavedToken,
  createSavedTokenName,
  createTokenRequest,
  readRefreshToken,
  type SavedToken,
  type TokenKind,
} from './sign-in/access-token.js';
import {
  type ClientRegistration,
  registerThirdPartyClient,
} from './sign-in/client-registration.js';
import {
  GRAPHQL_PATH,
  type GraphqlCall,
  type GraphqlReply,
  readGraphqlReply,
} from './graphql-reply.js';
import {
  createMerchandisingHeaders,
  MERCHANDISING_PATH,
  readMerchandisingReply,
} from './merchandising-call.js';
import { BASE_APPLICATION_SCOPE } from './sign-in/oauth-scopes.js';
import {
  CALL_TIMEOUT_MILLISECONDS,
  calculateRetryWaitSeconds,
  FILE_TRANSFER_TIMEOUT_MILLISECONDS,
  fetchEbayReply,
  fetchTokenReply,
  loadReplyBytes,
  loadReplyString,
  MAX_DOCUMENT_BYTES,
  MAX_DOWNLOAD_BYTES,
  parseReplyDocument,
  readDownloadFileName,
  requireSuccessfulReply,
} from './reply.js';
import { createRequestHeaders, type EbayRequest } from './request.js';
import { saveDownloadedFile } from './files/saved-download-file.js';
import {
  createSignatureHeaders,
  type SignatureHeaders,
} from './sign-in/signature.js';
import {
  createTradingHeaders,
  createTradingRequestXml,
  readTradingReply,
  TRADING_PATH,
  type TradingReplyFields,
} from './trading-call.js';
import { type FileUpload, loadUploadBody } from './files/upload-body.js';
import { createEbayUrl } from './url.js';

const TOKEN_PATH = '/identity/v1/oauth2/token';

/** A call that is ready to be signed and sent, as often as eBay needs. */
interface OutgoingCall {
  ebayRequest: EbayRequest;
  mediaTypeHeaders: Record<string, string>;
  requestBytes: Uint8Array<ArrayBuffer> | null;
  timeoutMilliseconds: number;
}

export class EbayClient {
  /** Saved access tokens by createSavedTokenName, so each application scope keeps its own token. */
  private readonly savedTokens = new Map<string, SavedToken>();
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

  async sendRequest(ebayRequest: EbayRequest): Promise<unknown> {
    const outgoingCall: OutgoingCall = {
      ebayRequest,
      mediaTypeHeaders: {},
      requestBytes: null,
      timeoutMilliseconds: CALL_TIMEOUT_MILLISECONDS,
    };

    if (ebayRequest.document != null) {
      outgoingCall.mediaTypeHeaders = { 'Content-Type': 'application/json' };
      outgoingCall.requestBytes = Buffer.from(
        JSON.stringify(ebayRequest.document),
      );
    }

    const ebayReply = await this.fetchReplyWithRetry(outgoingCall);
    return parseReplyDocument(ebayReply, ebayRequest.path);
  }

  /** Sends one Trading API call as XML for the signed-in seller and returns eBay's reply fields. */
  async sendTradingCall(
    callName: string,
    requestFields: Record<string, unknown>,
  ): Promise<TradingReplyFields> {
    const accessToken = await this.getAccessToken(
      'user',
      BASE_APPLICATION_SCOPE,
    );
    const tradingHeaders = createTradingHeaders(
      callName,
      this.credentials.marketplaceId,
    );

    let tokenPrefix: EbayRequest['tokenPrefix'] = 'Bearer';

    // eBay's picture service answers "Bad scheme: Bearer" to the usual prefix.
    if (callName == 'UploadSiteHostedPictures') {
      tokenPrefix = 'IAF';
    }

    return this.sendTradingXml(callName, requestFields, {
      method: 'POST',
      path: TRADING_PATH,
      tokenKind: 'user',
      tokenPrefix,
      extraHeaders: { ...tradingHeaders, 'X-EBAY-API-IAF-TOKEN': accessToken },
    });
  }

  /**
   * Sends one Trading API call about an older Auth'n'Auth token.
   * The seller's own sign-in is left out, so a call such as RevokeToken can't revoke it.
   */
  async sendTradingTokenCall(
    callName: string,
    authToken: string,
    requestFields: Record<string, unknown> = {},
  ): Promise<TradingReplyFields> {
    const tokenFields = {
      RequesterCredentials: { eBayAuthToken: authToken },
      ...requestFields,
    };

    return this.sendTradingXml(callName, tokenFields, {
      method: 'POST',
      path: TRADING_PATH,
      tokenKind: 'application',
      extraHeaders: createTradingHeaders(
        callName,
        this.credentials.marketplaceId,
      ),
    });
  }

  private async sendTradingXml(
    callName: string,
    requestFields: Record<string, unknown>,
    ebayRequest: EbayRequest,
  ): Promise<TradingReplyFields> {
    const requestXml = createTradingRequestXml(callName, requestFields);

    const ebayReply = await this.fetchReplyWithRetry({
      ebayRequest,
      mediaTypeHeaders: {},
      requestBytes: Buffer.from(requestXml),
      timeoutMilliseconds: CALL_TIMEOUT_MILLISECONDS,
    });
    const replyXml = await loadReplyString(
      ebayReply,
      MAX_DOCUMENT_BYTES,
      callName,
    );

    return readTradingReply(callName, replyXml);
  }

  /**
   * Sends one GraphQL operation for the signed-in seller.
   * @see https://developer.ebay.com/develop/guides/sell/using-ebay-graphql-apis
   */
  async sendGraphqlCall({
    operationName,
    query,
    input,
  }: GraphqlCall): Promise<GraphqlReply> {
    const replyDocument = await this.sendRequest({
      method: 'POST',
      path: GRAPHQL_PATH,
      tokenKind: 'user',
      host: 'graphqlapi',
      document: { query, variables: { input } },
    });

    return readGraphqlReply(operationName, replyDocument);
  }

  /** Sends one Merchandising API call, such as getSimilarItems, and returns eBay's reply fields. */
  async sendMerchandisingCall(
    callName: string,
    requestFields: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    const replyDocument = await this.sendRequest({
      method: 'POST',
      path: MERCHANDISING_PATH,
      tokenKind: 'application',
      host: 'svcs',
      extraHeaders: createMerchandisingHeaders(callName, this.credentials),
      document: { [`${callName}Request`]: requestFields },
    });

    return readMerchandisingReply(callName, replyDocument);
  }

  /** Registers an app for a financial provider, which signs in with its own certificate instead of a token. */
  async registerThirdPartyClient(
    clientRegistration: ClientRegistration,
  ): Promise<unknown> {
    return registerThirdPartyClient(this.credentials.site, clientRegistration);
  }

  /** Sends a local file and returns eBay's JSON, or the Location of what it created. */
  async uploadFile(
    ebayRequest: EbayRequest,
    fileUpload: FileUpload,
  ): Promise<unknown> {
    const { requestBytes, mediaType } = await loadUploadBody(fileUpload);

    const ebayReply = await this.fetchReplyWithRetry({
      ebayRequest,
      mediaTypeHeaders: { 'Content-Type': mediaType },
      requestBytes,
      timeoutMilliseconds: FILE_TRANSFER_TIMEOUT_MILLISECONDS,
    });
    const ebayDocument = await parseReplyDocument(ebayReply, ebayRequest.path);
    const createdLocation = ebayReply.headers.get('location');

    if (ebayDocument == null && createdLocation != null) {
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

    if (downloadFolder == null) {
      throw new Error('EBAY_DOWNLOAD_FOLDER is missing');
    }

    const ebayReply = await this.fetchReplyWithRetry({
      ebayRequest,
      mediaTypeHeaders: { Accept: '*/*' },
      requestBytes: null,
      timeoutMilliseconds: FILE_TRANSFER_TIMEOUT_MILLISECONDS,
    });
    // The whole reply is read before a file is opened, so a broken download leaves no file.
    const fileBytes = await loadReplyBytes(
      ebayReply,
      MAX_DOWNLOAD_BYTES,
      ebayRequest.path,
    );

    return saveDownloadedFile({
      downloadFolder,
      suggestedFileName: readDownloadFileName(ebayReply, fallbackFileName),
      fallbackFileName,
      fileBytes,
    });
  }

  /** Trades the code from eBay's sign-in page for a long-lived refresh token. */
  async exchangeAuthorizationCode(
    authorizationCode: string,
    ruName: string,
  ): Promise<string> {
    const tokenRequest = createCodeExchangeRequest(
      this.credentials,
      authorizationCode,
      ruName,
    );
    const tokenReply = await fetchTokenReply(
      this.createTokenUrl(),
      tokenRequest,
      'the sign-in code exchange',
    );

    return readRefreshToken(tokenReply);
  }

  /** Sends the call, and tries again after a short wait when eBay answers 429. */
  private async fetchReplyWithRetry(
    outgoingCall: OutgoingCall,
  ): Promise<Response> {
    const { ebayRequest } = outgoingCall;
    const accessToken = await this.getAccessToken(
      ebayRequest.tokenKind,
      ebayRequest.applicationScope ?? BASE_APPLICATION_SCOPE,
    );

    let tryNumber = 1;
    let ebayReply = await this.fetchSignedReply(outgoingCall, accessToken);
    let retryWaitSeconds = calculateRetryWaitSeconds(ebayReply, tryNumber);

    while (retryWaitSeconds != null) {
      // biome-ignore lint/performance/noAwaitInLoops: each try must wait for the one before it.
      await ebayReply.body?.cancel();
      await waitFor(retryWaitSeconds * 1000);

      tryNumber += 1;
      ebayReply = await this.fetchSignedReply(outgoingCall, accessToken);
      retryWaitSeconds = calculateRetryWaitSeconds(ebayReply, tryNumber);
    }

    return requireSuccessfulReply(ebayReply, ebayRequest.path);
  }

  /** Signs the call and sends it once. Each try is signed again, because the signature holds the time it was made. */
  private fetchSignedReply(
    outgoingCall: OutgoingCall,
    accessToken: string,
  ): Promise<Response> {
    const { ebayRequest, mediaTypeHeaders, requestBytes, timeoutMilliseconds } =
      outgoingCall;
    const url = createEbayUrl({
      site: this.credentials.site,
      host: ebayRequest.host ?? 'api',
      endpointPath: ebayRequest.path,
      query: ebayRequest.query,
    });
    let signatureHeaders: SignatureHeaders | null = null;

    if (this.signingKey != null) {
      signatureHeaders = createSignatureHeaders(
        this.signingKey,
        { method: ebayRequest.method, url, requestBytes },
        Math.floor(this.currentTimeMilliseconds() / 1000),
      );
    }

    const headers = createRequestHeaders({
      ebayRequest,
      mediaTypeHeaders,
      credentials: this.credentials,
      accessToken,
      signatureHeaders,
    });

    return fetchEbayReply({
      url,
      fetchSettings: {
        method: ebayRequest.method,
        headers,
        body: requestBytes,
      },
      callName: ebayRequest.path,
      timeoutMilliseconds,
    });
  }

  private createTokenUrl(): URL {
    return createEbayUrl({
      site: this.credentials.site,
      host: 'api',
      endpointPath: TOKEN_PATH,
    });
  }

  private async getAccessToken(
    tokenKind: TokenKind,
    applicationScope: string,
  ): Promise<string> {
    const savedTokenName = createSavedTokenName(tokenKind, applicationScope);
    const savedToken = this.savedTokens.get(savedTokenName);

    if (
      savedToken != null &&
      this.currentTimeMilliseconds() < savedToken.expiresAtMilliseconds
    ) {
      return savedToken.accessToken;
    }

    const tokenReply = await fetchTokenReply(
      this.createTokenUrl(),
      createTokenRequest(this.credentials, tokenKind, applicationScope),
      `the token request for ${savedTokenName}`,
    );
    const freshToken = createSavedToken(
      tokenReply,
      this.currentTimeMilliseconds(),
    );

    this.savedTokens.set(savedTokenName, freshToken);
    return freshToken.accessToken;
  }
}
