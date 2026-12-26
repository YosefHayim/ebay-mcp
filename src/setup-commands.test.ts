import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { EbayClient } from './ebay/client.js';
import type { EbayCredentials } from './environment.js';
import {
  checkSetup,
  pickBrowserOpener,
  readSignInCode,
} from './setup-commands.js';

const SIGN_IN_STATE = 'state-from-this-sign-in';

const signedInCredentials: EbayCredentials = {
  clientId: 'client-id',
  clientSecret: 'client-secret',
  site: 'sandbox',
  refreshToken: 'refresh-token',
  marketplaceId: 'EBAY_US',
  contentLanguage: 'en-US',
  buyerLocation: null,
};

describe('checkSetup', function describeCheckSetup() {
  let printedLines: string[] = [];

  beforeEach(function capturePrintedLines() {
    printedLines = [];

    function keepPrintedLine(printedLine: string): void {
      printedLines.push(printedLine);
    }

    vi.spyOn(console, 'log').mockImplementation(keepPrintedLine);
    vi.spyOn(console, 'error').mockImplementation(keepPrintedLine);
    vi.stubEnv('EBAY_SIGNING_KEY_JWE', '');
    vi.stubEnv('EBAY_SIGNING_PRIVATE_KEY', '');
    vi.stubEnv('EBAY_DOWNLOAD_FOLDER', '');
  });

  afterEach(function restoreMocksAfterSetupCheck() {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  /** eBay accepts every call, except those whose address ends with the refused path. */
  function stubEbayRefusing(refusedPath: string | null): void {
    vi.stubGlobal('fetch', function answerCall(calledUrl: URL) {
      if (refusedPath != null && calledUrl.pathname.endsWith(refusedPath)) {
        return Promise.resolve(new Response('refused', { status: 401 }));
      }

      return Promise.resolve(
        Response.json({ access_token: 'token', expires_in: 7200 }),
      );
    });
  }

  test('passes when eBay accepts the app keys and the seller', async function passesWithAcceptedKeysAndSeller() {
    stubEbayRefusing(null);

    const isHealthy = await checkSetup(
      new EbayClient(signedInCredentials),
      signedInCredentials,
      '/settings/.env',
    );

    expect(isHealthy).toBe(true);
    expect(printedLines).toEqual([
      'eBay site: sandbox',
      'settings file: /settings/.env',
      'ok    app keys work',
      'ok    seller sign-in works',
      'skip  no signing key; only EU and UK sellers need one',
      'skip  EBAY_DOWNLOAD_FOLDER is not set; downloads are off',
    ]);
  });

  test('fails when eBay refuses the app keys', async function failsOnRefusedAppKeys() {
    stubEbayRefusing('/v1_beta/rate_limit/');

    const isHealthy = await checkSetup(
      new EbayClient(signedInCredentials),
      signedInCredentials,
      '/settings/.env',
    );

    expect(isHealthy).toBe(false);
    expect(printedLines).toContain('fail  app keys were refused');
    expect(printedLines).toContain('ok    seller sign-in works');
  });

  test('fails when eBay refuses the seller', async function failsOnRefusedSeller() {
    stubEbayRefusing('/user_rate_limit/');

    const isHealthy = await checkSetup(
      new EbayClient(signedInCredentials),
      signedInCredentials,
      '/settings/.env',
    );

    expect(isHealthy).toBe(false);
    expect(printedLines).toContain('ok    app keys work');
    expect(printedLines).toContain(
      'fail  seller sign-in was refused; run ebay-mcp login',
    );
  });

  test('passes without a seller sign-in, and says it is missing', async function passesWithoutSellerSignIn() {
    stubEbayRefusing(null);
    const credentials = { ...signedInCredentials, refreshToken: null };

    const isHealthy = await checkSetup(
      new EbayClient(credentials),
      credentials,
      '/settings/.env',
    );

    expect(isHealthy).toBe(true);
    expect(printedLines).toContain(
      'skip  no seller sign-in yet; run ebay-mcp login',
    );
  });
});

describe('readSignInCode', function describeReadSignInCode() {
  test('returns the code when the state matches this sign-in', function returnsCodeForMatchingState() {
    const signedInAddress = `https://example.com/accepted?state=${SIGN_IN_STATE}&code=v%5E1.1&expires_in=299`;

    expect(readSignInCode(`  ${signedInAddress}\n`, SIGN_IN_STATE)).toBe(
      'v^1.1',
    );
  });

  test.each([
    ['no state', 'https://example.com/accepted?code=abc'],
    ['another state', 'https://example.com/accepted?state=other&code=abc'],
    ['an empty state', 'https://example.com/accepted?state=&code=abc'],
  ])('refuses an address with %s', function refusesBadSignInAddress(_caseName, signedInAddress) {
    function pickForeignCode(): void {
      readSignInCode(signedInAddress, SIGN_IN_STATE);
    }

    expect(pickForeignCode).toThrow(
      'The pasted address is not from this sign-in',
    );
  });

  test('refuses an address with the right state but no code', function refusesAddressWithoutCode() {
    function pickMissingCode(): void {
      readSignInCode(
        `https://example.com/accepted?state=${SIGN_IN_STATE}`,
        SIGN_IN_STATE,
      );
    }

    expect(pickMissingCode).toThrow('The pasted address has no code');
  });
});

describe('pickBrowserOpener', function describeBrowserOpener() {
  const signInUrl = new URL(
    'https://auth.ebay.com/oauth2/authorize?client_id=a&scope=b c&state=s',
  );

  test('hands the address to rundll32 on Windows, not to cmd', function usesRundllOnWindows() {
    expect(pickBrowserOpener(signInUrl, 'win32', 'C:\\Windows')).toEqual({
      program: 'C:\\Windows\\System32\\rundll32.exe',
      programArguments: ['url.dll,FileProtocolHandler', signInUrl.href],
    });
  });

  test('opens nothing on Windows when the Windows folder is unknown', function opensNothingWithoutWindowsFolder() {
    expect(pickBrowserOpener(signInUrl, 'win32', null)).toBeNull();
  });

  test('uses open on macOS and xdg-open elsewhere', function usesOpenOrXdgOpen() {
    expect(pickBrowserOpener(signInUrl, 'darwin', null)?.program).toBe('open');
    expect(pickBrowserOpener(signInUrl, 'linux', null)?.program).toBe(
      'xdg-open',
    );
  });

  test('opens only https addresses', function opensOnlyHttpsAddresses() {
    const fileUrl = new URL('file:///etc/passwd');

    expect(pickBrowserOpener(fileUrl, 'darwin', null)).toBeNull();
  });
});
