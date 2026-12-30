import { Buffer } from 'node:buffer';
import { generateKeyPairSync } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { TokenKind } from './sign-in/access-token.js';
import { EbayClient } from './client.js';
import type { EbayCredentials } from '../environment.js';

const credentials: EbayCredentials = {
  clientId: 'client-id',
  clientSecret: 'client-secret',
  site: 'sandbox',
  refreshToken: 'refresh+token',
  marketplaceId: 'EBAY_US',
  contentLanguage: 'en-US',
  buyerLocation: null,
};

function getEbayDocument(
  client: EbayClient,
  endpointPath: string,
  tokenKind: TokenKind,
): Promise<unknown> {
  return client.sendRequest({
    method: 'GET',
    path: endpointPath,
    tokenKind,
  });
}

const RATE_LIMIT_PATH = '/developer/analytics/v1_beta/rate_limit/';
const USER_RATE_LIMIT_PATH = '/developer/analytics/v1_beta/user_rate_limit/';

function createTokenReply(
  accessToken = 'app-token',
  expiresIn = 7200,
): Response {
  const document = { access_token: accessToken, expires_in: expiresIn };
  const serializedDocument = JSON.stringify(document);
  return new Response(serializedDocument, {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

function createDocumentReply(document: unknown, status = 200): Response {
  const serializedDocument = JSON.stringify(document);
  return new Response(serializedDocument, {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function createRateLimitReply(retryAfter: string): Response {
  return new Response('{"message":"slow down"}', {
    status: 429,
    headers: { 'Content-Type': 'application/json', 'Retry-After': retryAfter },
  });
}

function stubEbayFetch(replies: (Response | Error)[]): Request[] {
  const calls: Request[] = [];
  let replyIndex = 0;

  function replyToFetch(
    requestUrl: RequestInfo | URL,
    fetchSettings?: RequestInit,
  ): Promise<Response> {
    const request = new Request(requestUrl, fetchSettings);
    calls.push(request);
    const nextReply = replies[replyIndex];
    replyIndex += 1;

    const isMissing = nextReply == null;
    if (isMissing) {
      return Promise.reject(new Error('unexpected eBay call'));
    }

    const isFailure = nextReply instanceof Error;
    if (isFailure) {
      return Promise.reject(nextReply);
    }

    return Promise.resolve(nextReply);
  }

  vi.stubGlobal('fetch', replyToFetch);
  return calls;
}

function createEncodedClientPair(): string {
  const pair = 'client-id:client-secret';
  const pairBytes = Buffer.from(pair, 'utf8');
  return pairBytes.toString('base64');
}

function countTokenCalls(calls: Request[]): number {
  function isTokenCall(request: Request): boolean {
    return request.url.endsWith('/identity/v1/oauth2/token');
  }

  const tokenCalls = calls.filter(isTokenCall);
  return tokenCalls.length;
}

describe('sendRequest', function describeSendRequest() {
  afterEach(function restoreGlobalsAfterPost() {
    vi.unstubAllGlobals();
  });

  test('posts JSON to the apiz sandbox host', async function postsJsonToApizSandbox() {
    const calls = stubEbayFetch([
      createTokenReply(),
      createDocumentReply({ signingKeyId: 'key-1' }),
    ]);
    const client = new EbayClient(credentials);

    const created = await client.sendRequest({
      method: 'POST',
      path: '/developer/key_management/v1/signing_key',
      tokenKind: 'application',
      host: 'apiz',
      document: { signingKeyCipher: 'ED25519' },
    });

    expect(created).toEqual({ signingKeyId: 'key-1' });
    const [tokenCall, keyCall] = calls;
    expect(tokenCall?.url).toBe(
      'https://api.sandbox.ebay.com/identity/v1/oauth2/token',
    );
    expect(keyCall?.url).toBe(
      'https://apiz.sandbox.ebay.com/developer/key_management/v1/signing_key',
    );
    expect(keyCall?.method).toBe('POST');
    expect(keyCall?.headers.get('Content-Type')).toBe('application/json');
    const sent = await keyCall?.text();
    expect(sent).toBe('{"signingKeyCipher":"ED25519"}');
  });
});

describe('sendRequest with GET', function describeSendGetRequest() {
  afterEach(function restoreGlobalsAfterGet() {
    vi.unstubAllGlobals();
  });

  test('sends a basic token request and a bearer call on the sandbox host', async function sendsTokenAndBearerCallsOnSandbox() {
    const calls = stubEbayFetch([
      createTokenReply(),
      createDocumentReply({ rateLimits: [] }),
    ]);
    const client = new EbayClient(credentials);

    const limits = await getEbayDocument(
      client,
      RATE_LIMIT_PATH,
      'application',
    );

    expect(limits).toEqual({ rateLimits: [] });
    const [tokenCall, rateCall] = calls;
    expect(tokenCall?.url).toBe(
      'https://api.sandbox.ebay.com/identity/v1/oauth2/token',
    );
    expect(tokenCall?.method).toBe('POST');
    const tokenAuthorization = tokenCall?.headers.get('Authorization');
    const basic = createEncodedClientPair();
    expect(tokenAuthorization).toBe(`Basic ${basic}`);
    const tokenForm = await tokenCall?.text();
    const scope = encodeURIComponent('https://api.ebay.com/oauth/api_scope');
    expect(tokenForm).toBe(`grant_type=client_credentials&scope=${scope}`);
    expect(tokenCall?.headers.get('Content-Type')).toBe(
      'application/x-www-form-urlencoded',
    );
    expect(rateCall?.url).toBe(
      `https://api.sandbox.ebay.com${RATE_LIMIT_PATH}`,
    );
    expect(rateCall?.method).toBe('GET');
    expect(rateCall?.headers.get('Authorization')).toBe('Bearer app-token');
    expect(rateCall?.headers.get('Accept')).toBe('application/json');
    expect(rateCall?.headers.get('Content-Language')).toBe('en-US');
    expect(rateCall?.headers.get('X-EBAY-C-MARKETPLACE-ID')).toBe('EBAY_US');
    expect(rateCall?.headers.get('Content-Type')).toBeNull();
  });

  test('calls the production host when the site is production', async function callsProductionHost() {
    const calls = stubEbayFetch([
      createTokenReply(),
      createDocumentReply({ rateLimits: [] }),
    ]);
    const production: EbayCredentials = {
      clientId: credentials.clientId,
      clientSecret: credentials.clientSecret,
      site: 'production',
      refreshToken: credentials.refreshToken,
      marketplaceId: 'EBAY_GB',
      contentLanguage: 'en-GB',
      buyerLocation: null,
    };
    const client = new EbayClient(production);

    await getEbayDocument(client, RATE_LIMIT_PATH, 'application');

    const [tokenCall, rateCall] = calls;
    expect(tokenCall?.url).toBe(
      'https://api.ebay.com/identity/v1/oauth2/token',
    );
    expect(rateCall?.url).toBe(`https://api.ebay.com${RATE_LIMIT_PATH}`);
    expect(rateCall?.headers.get('X-EBAY-C-MARKETPLACE-ID')).toBe('EBAY_GB');
    expect(rateCall?.headers.get('Content-Language')).toBe('en-GB');
    expect(rateCall?.headers.get('Accept-Language')).toBe('en-GB');
  });

  test('reuses the application token until it expires', async function reusesApplicationToken() {
    let clock = 1_000_000;

    function currentTimeMilliseconds(): number {
      return clock;
    }

    const calls = stubEbayFetch([
      createTokenReply('app-token', 120),
      createDocumentReply({ rateLimits: ['first'] }),
      createDocumentReply({ rateLimits: ['second'] }),
      createTokenReply('next-token', 120),
      createDocumentReply({ rateLimits: ['third'] }),
    ]);
    const client = new EbayClient(credentials, null, currentTimeMilliseconds);

    const first = await getEbayDocument(client, RATE_LIMIT_PATH, 'application');
    const second = await getEbayDocument(
      client,
      RATE_LIMIT_PATH,
      'application',
    );
    const threeHoursMilliseconds = 3 * 60 * 60 * 1000;
    clock += threeHoursMilliseconds;
    const third = await getEbayDocument(client, RATE_LIMIT_PATH, 'application');

    expect(first).toEqual({ rateLimits: ['first'] });
    expect(second).toEqual({ rateLimits: ['second'] });
    expect(third).toEqual({ rateLimits: ['third'] });
    const [, , , , refreshedRateCall] = calls;
    expect(countTokenCalls(calls)).toBe(2);
    expect(refreshedRateCall?.headers.get('Authorization')).toBe(
      'Bearer next-token',
    );
  });

  test('throws when the token request cannot connect', async function throwsWhenTokenRequestCannotConnect() {
    stubEbayFetch([new Error('offline')]);
    const client = new EbayClient(credentials);

    async function getRateLimits(): Promise<unknown> {
      const limits = await getEbayDocument(
        client,
        RATE_LIMIT_PATH,
        'application',
      );
      return limits;
    }

    await expect(getRateLimits()).rejects.toThrow(
      'eBay request failed for the token request',
    );
  });

  test('throws when the token request is rejected', async function throwsWhenTokenRequestRejected() {
    stubEbayFetch([createDocumentReply({ error: 'invalid_client' }, 401)]);
    const client = new EbayClient(credentials);

    async function getRateLimits(): Promise<unknown> {
      const limits = await getEbayDocument(
        client,
        RATE_LIMIT_PATH,
        'application',
      );
      return limits;
    }

    await expect(getRateLimits()).rejects.toThrow(
      'eBay returned 401 for the token request',
    );
  });

  test('throws when the access token is missing', async function throwsWhenAccessTokenMissing() {
    stubEbayFetch([createDocumentReply({ expires_in: 7200 })]);
    const client = new EbayClient(credentials);

    async function getRateLimits(): Promise<unknown> {
      const limits = await getEbayDocument(
        client,
        RATE_LIMIT_PATH,
        'application',
      );
      return limits;
    }

    await expect(getRateLimits()).rejects.toThrow(
      'eBay did not return an access token',
    );
  });

  test('throws when expires_in is missing', async function throwsWhenExpiresInMissing() {
    stubEbayFetch([createDocumentReply({ access_token: 'app-token' })]);
    const client = new EbayClient(credentials);

    async function getRateLimits(): Promise<unknown> {
      const limits = await getEbayDocument(
        client,
        RATE_LIMIT_PATH,
        'application',
      );
      return limits;
    }

    await expect(getRateLimits()).rejects.toThrow(
      'eBay did not return expires_in',
    );
  });

  test('throws when the call is rejected', async function throwsWhenCallRejected() {
    stubEbayFetch([
      createTokenReply(),
      createDocumentReply({ message: 'not allowed' }, 403),
    ]);
    const client = new EbayClient(credentials);

    await expect(
      getEbayDocument(client, RATE_LIMIT_PATH, 'application'),
    ).rejects.toThrow(
      `eBay returned 403 for ${RATE_LIMIT_PATH}: {"message":"not allowed"}`,
    );
  });

  test('sends a 429 call again after the Retry-After wait', async function retriesRateLimitedCall() {
    const calls = stubEbayFetch([
      createTokenReply(),
      createRateLimitReply('0'),
      createDocumentReply({ rateLimits: [] }),
    ]);
    const client = new EbayClient(credentials);

    const limits = await getEbayDocument(
      client,
      RATE_LIMIT_PATH,
      'application',
    );

    expect(limits).toEqual({ rateLimits: [] });
    expect(calls).toHaveLength(3);
  });

  test('gives up after three 429 replies', async function givesUpAfterThreeRateLimits() {
    const calls = stubEbayFetch([
      createTokenReply(),
      createRateLimitReply('0'),
      createRateLimitReply('0'),
      createRateLimitReply('0'),
    ]);
    const client = new EbayClient(credentials);

    await expect(
      getEbayDocument(client, RATE_LIMIT_PATH, 'application'),
    ).rejects.toThrow(`eBay returned 429 for ${RATE_LIMIT_PATH}`);
    expect(calls).toHaveLength(4);
  });

  test('fails at once when Retry-After asks for a long wait', async function failsFastOnLongRetryWait() {
    const calls = stubEbayFetch([
      createTokenReply(),
      createRateLimitReply('60'),
    ]);
    const client = new EbayClient(credentials);

    await expect(
      getEbayDocument(client, RATE_LIMIT_PATH, 'application'),
    ).rejects.toThrow(`eBay returned 429 for ${RATE_LIMIT_PATH}`);
    expect(calls).toHaveLength(2);
  });

  test('throws when the call cannot connect', async function throwsWhenCallCannotConnect() {
    stubEbayFetch([createTokenReply(), new Error('offline')]);
    const client = new EbayClient(credentials);

    async function getRateLimits(): Promise<unknown> {
      const limits = await getEbayDocument(
        client,
        RATE_LIMIT_PATH,
        'application',
      );
      return limits;
    }

    await expect(getRateLimits()).rejects.toThrow(
      `eBay request failed for ${RATE_LIMIT_PATH}`,
    );
  });

  test('throws when the call is not JSON', async function throwsWhenCallReplyIsNotJson() {
    const html = new Response('<html></html>', { status: 200 });
    stubEbayFetch([createTokenReply(), html]);
    const client = new EbayClient(credentials);

    async function getRateLimits(): Promise<unknown> {
      const limits = await getEbayDocument(
        client,
        RATE_LIMIT_PATH,
        'application',
      );
      return limits;
    }

    await expect(getRateLimits()).rejects.toThrow(
      `eBay returned unreadable JSON for ${RATE_LIMIT_PATH}`,
    );
  });

  test('refreshes a user token and sends it as a bearer', async function sendsRefreshedUserToken() {
    const calls = stubEbayFetch([
      createTokenReply('user-token'),
      createDocumentReply({ rateLimits: [] }),
    ]);
    const client = new EbayClient(credentials);

    const limits = await getEbayDocument(client, USER_RATE_LIMIT_PATH, 'user');

    expect(limits).toEqual({ rateLimits: [] });
    const [tokenCall, rateCall] = calls;
    const tokenForm = await tokenCall?.text();
    const encodedRefreshToken = encodeURIComponent('refresh+token');
    expect(tokenForm).toBe(
      `grant_type=refresh_token&refresh_token=${encodedRefreshToken}`,
    );

    const hasScope = tokenForm?.includes('scope=') == true;
    expect(hasScope).toBe(false);
    expect(rateCall?.url).toBe(
      `https://api.sandbox.ebay.com${USER_RATE_LIMIT_PATH}`,
    );
    expect(rateCall?.headers.get('Authorization')).toBe('Bearer user-token');
  });

  test('rejects a user call when the refresh token is missing', async function rejectsUserCallWithoutRefreshToken() {
    stubEbayFetch([]);
    const withoutRefresh: EbayCredentials = {
      clientId: credentials.clientId,
      clientSecret: credentials.clientSecret,
      site: credentials.site,
      refreshToken: null,
      marketplaceId: credentials.marketplaceId,
      contentLanguage: credentials.contentLanguage,
      buyerLocation: null,
    };
    const client = new EbayClient(withoutRefresh);

    async function getRateLimits(): Promise<unknown> {
      const limits = await getEbayDocument(
        client,
        USER_RATE_LIMIT_PATH,
        'user',
      );
      return limits;
    }

    await expect(getRateLimits()).rejects.toThrow(
      'EBAY_USER_REFRESH_TOKEN is missing',
    );
  });

  test('keeps the user token apart from the application token', async function keepsUserAndApplicationTokensApart() {
    const calls = stubEbayFetch([
      createTokenReply('user-token'),
      createDocumentReply({ rateLimits: ['user'] }),
      createTokenReply('app-token'),
      createDocumentReply({ rateLimits: ['app'] }),
      createDocumentReply({ rateLimits: ['user-again'] }),
    ]);
    const client = new EbayClient(credentials);

    const first = await getEbayDocument(client, USER_RATE_LIMIT_PATH, 'user');
    const second = await getEbayDocument(
      client,
      RATE_LIMIT_PATH,
      'application',
    );
    const third = await getEbayDocument(client, USER_RATE_LIMIT_PATH, 'user');

    expect(first).toEqual({ rateLimits: ['user'] });
    expect(second).toEqual({ rateLimits: ['app'] });
    expect(third).toEqual({ rateLimits: ['user-again'] });
    expect(countTokenCalls(calls)).toBe(2);
    const [, userRateCall, , appRateCall, userRateAgain] = calls;
    expect(userRateCall?.headers.get('Authorization')).toBe(
      'Bearer user-token',
    );
    expect(appRateCall?.headers.get('Authorization')).toBe('Bearer app-token');
    expect(userRateAgain?.headers.get('Authorization')).toBe(
      'Bearer user-token',
    );
  });
});

describe('signing, files, and sign-in', function describeSigningFilesAndSignIn() {
  let workFolder = '';

  beforeEach(async function createSigningWorkFolder() {
    workFolder = await mkdtemp(path.join(tmpdir(), 'ebay-mcp-'));
  });

  afterEach(async function removeSigningWorkFolder() {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    await rm(workFolder, { recursive: true, force: true });
  });

  test('signs every call when a signing key is set', async function signsEveryCall() {
    const { privateKey } = generateKeyPairSync('ed25519');
    const signingKey = {
      jwe: 'test-jwe',
      privateKey: privateKey
        .export({ format: 'der', type: 'pkcs8' })
        .toString('base64'),
    };
    const calls = stubEbayFetch([
      createTokenReply(),
      createDocumentReply({ refundId: 'refund-1' }),
    ]);
    const client = new EbayClient(credentials, signingKey);

    await client.sendRequest({
      method: 'POST',
      path: '/sell/fulfillment/v1/order/1/issue_refund',
      tokenKind: 'application',
      host: 'apiz',
      document: { reasonForRefund: 'BUYER_CANCEL' },
    });

    const [tokenCall, refundCall] = calls;
    expect(tokenCall?.headers.get('x-ebay-signature-key')).toBeNull();
    expect(refundCall?.headers.get('x-ebay-signature-key')).toBe('test-jwe');
    const contentDigest = refundCall?.headers.get('Content-Digest') ?? '';
    const signature = refundCall?.headers.get('Signature') ?? '';
    expect(contentDigest.startsWith('sha-256=:')).toBe(true);
    expect(signature.startsWith('sig1=:')).toBe(true);
  });

  test('uploads a file as multipart and returns the created location', async function uploadsFileAsMultipart() {
    vi.stubEnv('EBAY_MCP_MEDIA_DIRS', workFolder);
    const filePath = path.join(workFolder, 'evidence.pdf');
    await writeFile(filePath, 'pdf-bytes');
    const calls = stubEbayFetch([
      createTokenReply(),
      new Response(null, {
        status: 201,
        headers: { Location: 'https://apiz.sandbox.ebay.com/doc/1' },
      }),
    ]);
    const client = new EbayClient(credentials);

    const uploaded = await client.uploadFile(
      {
        method: 'POST',
        path: '/commerce/media/v1_beta/post_order/document',
        tokenKind: 'user',
        host: 'apiz',
      },
      {
        filePath,
        formFieldName: 'file',
        formFields: { entityType: 'RETURN' },
        uploadLimits: { fileExtensions: ['.pdf'], maxFileBytes: 100 },
      },
    );

    expect(uploaded).toEqual({
      location: 'https://apiz.sandbox.ebay.com/doc/1',
    });
    const [, uploadCall] = calls;
    const uploadForm = await uploadCall?.formData();
    const uploadedFile = uploadForm?.get('file');
    const isFile = uploadedFile instanceof File;
    expect(isFile).toBe(true);
    expect(uploadForm?.get('entityType')).toBe('RETURN');
  });

  test('uploads raw bytes when there is no form field', async function uploadsRawBytes() {
    vi.stubEnv('EBAY_MCP_MEDIA_DIRS', workFolder);
    const filePath = path.join(workFolder, 'clip.mp4');
    await writeFile(filePath, 'video-bytes');
    const calls = stubEbayFetch([
      createTokenReply(),
      new Response(null, { status: 200 }),
    ]);
    const client = new EbayClient(credentials);

    const uploaded = await client.uploadFile(
      {
        method: 'POST',
        path: '/commerce/media/v1_beta/video/v1/upload',
        tokenKind: 'user',
        host: 'apim',
      },
      {
        filePath,
        formFieldName: null,
        uploadLimits: { fileExtensions: null, maxFileBytes: null },
      },
    );

    expect(uploaded).toBeNull();
    const [, uploadCall] = calls;
    expect(uploadCall?.headers.get('Content-Type')).toBe(
      'application/octet-stream',
    );
    expect(await uploadCall?.text()).toBe('video-bytes');
  });

  test('saves a download in the download folder under its own name', async function savesDownloadUnderOwnName() {
    vi.stubEnv('EBAY_DOWNLOAD_FOLDER', workFolder);
    stubEbayFetch([
      createTokenReply(),
      new Response('sku\tprice', {
        status: 200,
        headers: {
          'Content-Disposition': 'attachment; filename="../report.tsv"',
        },
      }),
    ]);
    const client = new EbayClient(credentials);

    const savedPath = await client.downloadFile(
      {
        method: 'GET',
        path: '/sell/marketing/v1/ad_report/1',
        tokenKind: 'user',
      },
      'report-1',
    );

    expect(savedPath).toBe(path.join(workFolder, 'report.tsv'));
    expect(await readFile(savedPath, 'utf8')).toBe('sku\tprice');
  });

  test('rejects a download when the download folder is missing', async function rejectsDownloadWithoutFolder() {
    vi.stubEnv('EBAY_DOWNLOAD_FOLDER', '');
    stubEbayFetch([]);
    const client = new EbayClient(credentials);

    const download = client.downloadFile(
      {
        method: 'GET',
        path: '/sell/marketing/v1/ad_report/1',
        tokenKind: 'user',
      },
      'report-1',
    );

    await expect(download).rejects.toThrow('EBAY_DOWNLOAD_FOLDER is missing');
  });

  test('trades a sign-in code for a refresh token', async function tradesSignInCodeForRefreshToken() {
    const calls = stubEbayFetch([
      createDocumentReply({
        access_token: 'user-token',
        expires_in: 7200,
        refresh_token: 'new-refresh-token',
      }),
    ]);
    const client = new EbayClient(credentials);

    const refreshToken = await client.exchangeAuthorizationCode(
      'code-1',
      'my-ru-name',
    );

    expect(refreshToken).toBe('new-refresh-token');
    const [tokenCall] = calls;
    expect(await tokenCall?.text()).toBe(
      'grant_type=authorization_code&code=code-1&redirect_uri=my-ru-name',
    );
  });
});

describe('application scopes and buyer headers', function describeScopesAndBuyerHeaders() {
  afterEach(function restoreGlobalsAfterScopeCall() {
    vi.unstubAllGlobals();
  });

  const DEAL_SCOPE = 'https://api.ebay.com/oauth/api_scope/buy.deal';
  const FEED_SCOPE = 'https://api.ebay.com/oauth/api_scope/buy.item.feed';

  function getScopedDocument(
    client: EbayClient,
    applicationScope: string,
  ): Promise<unknown> {
    return client.sendRequest({
      method: 'GET',
      path: '/buy/deal/v1/event',
      tokenKind: 'application',
      applicationScope,
    });
  }

  test('keeps one application token per scope and reuses each', async function keepsOneTokenPerScope() {
    const calls = stubEbayFetch([
      createTokenReply('deal-token'),
      createDocumentReply({ events: ['deal'] }),
      createTokenReply('feed-token'),
      createDocumentReply({ events: ['feed'] }),
      createDocumentReply({ events: ['deal-again'] }),
    ]);
    const client = new EbayClient(credentials);

    await getScopedDocument(client, DEAL_SCOPE);
    await getScopedDocument(client, FEED_SCOPE);
    const third = await getScopedDocument(client, DEAL_SCOPE);

    const [dealTokenCall, dealCall, feedTokenCall, feedCall, dealAgainCall] =
      calls;
    expect(third).toEqual({ events: ['deal-again'] });
    expect(countTokenCalls(calls)).toBe(2);
    expect(new URLSearchParams(await dealTokenCall?.text()).get('scope')).toBe(
      DEAL_SCOPE,
    );
    expect(new URLSearchParams(await feedTokenCall?.text()).get('scope')).toBe(
      FEED_SCOPE,
    );
    expect(dealCall?.headers.get('Authorization')).toBe('Bearer deal-token');
    expect(feedCall?.headers.get('Authorization')).toBe('Bearer feed-token');
    expect(dealAgainCall?.headers.get('Authorization')).toBe(
      'Bearer deal-token',
    );
  });

  test('a refused scope fails only the calls that need it', async function failsOnlyCallsNeedingRefusedScope() {
    stubEbayFetch([
      createDocumentReply({ error: 'invalid_scope' }, 400),
      createTokenReply('base-token'),
      createDocumentReply({ rateLimits: [] }),
    ]);
    const client = new EbayClient(credentials);

    const refusedCall = getScopedDocument(client, DEAL_SCOPE);
    await expect(refusedCall).rejects.toThrow(
      `eBay returned 400 for the token request for application ${DEAL_SCOPE}`,
    );
    const baseDocument = await getEbayDocument(
      client,
      RATE_LIMIT_PATH,
      'application',
    );

    expect(baseDocument).toEqual({ rateLimits: [] });
  });

  test('does not put the client secret or pair in a token error', async function keepsSecretOutOfTokenError() {
    stubEbayFetch([createDocumentReply({ error: 'invalid_scope' }, 400)]);
    const client = new EbayClient(credentials);

    const refusedMessage = await getScopedDocument(client, DEAL_SCOPE).catch(
      function pickErrorMessage(refusal: unknown) {
        return String(refusal);
      },
    );

    expect(refusedMessage).not.toContain('client-secret');
    expect(refusedMessage).not.toContain(createEncodedClientPair());
  });

  test('call headers cannot replace the token or the marketplace', async function keepsTokenAndMarketplaceHeaders() {
    const calls = stubEbayFetch([
      createTokenReply('app-token'),
      createDocumentReply({}),
    ]);
    const client = new EbayClient(credentials);

    await client.sendRequest({
      method: 'GET',
      path: RATE_LIMIT_PATH,
      tokenKind: 'application',
      extraHeaders: {
        Authorization: 'Bearer other-token',
        'X-EBAY-C-MARKETPLACE-ID': 'EBAY_DE',
        Accept: 'text/tab-separated-values',
      },
    });

    const [, rateCall] = calls;
    expect(rateCall?.headers.get('Authorization')).toBe('Bearer app-token');
    expect(rateCall?.headers.get('X-EBAY-C-MARKETPLACE-ID')).toBe('EBAY_US');
    expect(rateCall?.headers.get('Accept')).toBe('text/tab-separated-values');
  });

  test('sends the buyer location only on calls that take it', async function sendsBuyerLocationOnlyWhereAccepted() {
    const calls = stubEbayFetch([
      createTokenReply('app-token'),
      createDocumentReply({}),
      createDocumentReply({}),
    ]);
    const client = new EbayClient({
      ...credentials,
      buyerLocation: 'country=US,zip=19406',
    });

    await client.sendRequest({
      method: 'GET',
      path: '/buy/browse/v1/item_summary/search',
      tokenKind: 'application',
      takesBuyerLocation: true,
    });
    await getEbayDocument(client, RATE_LIMIT_PATH, 'application');

    const [, searchCall, rateCall] = calls;
    expect(searchCall?.headers.get('X-EBAY-C-ENDUSERCTX')).toBe(
      'contextualLocation=country%3DUS%2Czip%3D19406',
    );
    expect(rateCall?.headers.has('X-EBAY-C-ENDUSERCTX')).toBe(false);
  });
});
