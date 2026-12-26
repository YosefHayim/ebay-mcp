import path from 'node:path';
import { afterEach, describe, expect, test, vi } from 'vitest';
import {
  readCredentials,
  readIsReadOnly,
  readLoginScopes,
  readSigningKey,
  readToolFamilyNames,
  readUploadFolders,
} from './environment.js';

function stubKeys(): void {
  vi.stubEnv('EBAY_CLIENT_ID', 'client-id');
  vi.stubEnv('EBAY_CLIENT_SECRET', 'client-secret');
  vi.stubEnv('EBAY_ENVIRONMENT', 'sandbox');
  vi.stubEnv('EBAY_USER_REFRESH_TOKEN', 'refresh-token');
  vi.stubEnv('EBAY_MARKETPLACE_ID', 'EBAY_US');
  vi.stubEnv('EBAY_CONTENT_LANGUAGE', 'en-US');
}

describe('readCredentials', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test('reads the keys and the sandbox site', () => {
    stubKeys();

    const credentials = readCredentials();

    expect(credentials).toEqual({
      clientId: 'client-id',
      clientSecret: 'client-secret',
      site: 'sandbox',
      refreshToken: 'refresh-token',
      marketplaceId: 'EBAY_US',
      contentLanguage: 'en-US',
      buyerLocation: null,
    });
  });

  test('defaults a missing site, marketplace, and language', () => {
    vi.stubEnv('EBAY_CLIENT_ID', 'client-id');
    vi.stubEnv('EBAY_CLIENT_SECRET', 'client-secret');
    vi.stubEnv('EBAY_ENVIRONMENT', undefined);
    vi.stubEnv('EBAY_USER_REFRESH_TOKEN', undefined);
    vi.stubEnv('EBAY_MARKETPLACE_ID', undefined);
    vi.stubEnv('EBAY_CONTENT_LANGUAGE', undefined);

    const credentials = readCredentials();

    expect(credentials.site).toBe('sandbox');
    expect(credentials.refreshToken).toBeNull();
    expect(credentials.marketplaceId).toBe('EBAY_US');
    expect(credentials.contentLanguage).toBe('en-US');
  });

  test('treats a blank refresh token as missing', () => {
    stubKeys();
    vi.stubEnv('EBAY_USER_REFRESH_TOKEN', '');

    const credentials = readCredentials();

    expect(credentials.refreshToken).toBeNull();
  });

  test('reads the production site', () => {
    stubKeys();
    vi.stubEnv('EBAY_ENVIRONMENT', 'production');

    const credentials = readCredentials();

    expect(credentials.site).toBe('production');
  });

  test('rejects a missing client id', () => {
    stubKeys();
    vi.stubEnv('EBAY_CLIENT_ID', '');

    function readCredentialsWithoutClientId(): void {
      readCredentials();
    }

    expect(readCredentialsWithoutClientId).toThrow('EBAY_CLIENT_ID is missing');
  });

  test('rejects a missing client secret', () => {
    stubKeys();
    vi.stubEnv('EBAY_CLIENT_SECRET', '');

    function readCredentialsWithoutClientSecret(): void {
      readCredentials();
    }

    expect(readCredentialsWithoutClientSecret).toThrow(
      'EBAY_CLIENT_SECRET is missing',
    );
  });

  test('rejects an unknown site', () => {
    stubKeys();
    vi.stubEnv('EBAY_ENVIRONMENT', 'staging');

    function readCredentialsWithUnknownSite(): void {
      readCredentials();
    }

    expect(readCredentialsWithUnknownSite).toThrow(
      'EBAY_ENVIRONMENT must be sandbox or production',
    );
  });
});

describe('readSigningKey', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test('returns null when no key is set', () => {
    vi.stubEnv('EBAY_SIGNING_KEY_JWE', '');
    vi.stubEnv('EBAY_SIGNING_PRIVATE_KEY', '');

    expect(readSigningKey()).toBeNull();
  });

  test('returns both parts of the key', () => {
    vi.stubEnv('EBAY_SIGNING_KEY_JWE', 'jwe');
    vi.stubEnv('EBAY_SIGNING_PRIVATE_KEY', 'private-key');

    expect(readSigningKey()).toEqual({ jwe: 'jwe', privateKey: 'private-key' });
  });

  test('rejects half a key', () => {
    vi.stubEnv('EBAY_SIGNING_KEY_JWE', 'jwe');
    vi.stubEnv('EBAY_SIGNING_PRIVATE_KEY', '');

    function readHalfSigningKey(): void {
      readSigningKey();
    }

    expect(readHalfSigningKey).toThrow('Set both EBAY_SIGNING_KEY_JWE');
  });
});

describe('readUploadFolders', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test('returns no folders when the setting is missing', () => {
    vi.stubEnv('EBAY_MCP_MEDIA_DIRS', undefined);

    expect(readUploadFolders()).toEqual([]);
  });

  test('splits the folders on the path list separator', () => {
    const folderList = ['/photos', ' /videos '].join(path.delimiter);
    vi.stubEnv('EBAY_MCP_MEDIA_DIRS', folderList);

    expect(readUploadFolders()).toEqual(['/photos', '/videos']);
  });

  test('rejects a relative folder', () => {
    vi.stubEnv('EBAY_MCP_MEDIA_DIRS', 'photos');

    function readRelativeUploadFolder(): void {
      readUploadFolders();
    }

    expect(readRelativeUploadFolder).toThrow(
      'EBAY_MCP_MEDIA_DIRS must list absolute folders',
    );
  });
});

describe('readToolFamilyNames', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test('keeps every family when the setting is missing or all', () => {
    vi.stubEnv('EBAY_MCP_TOOLS', undefined);
    expect(readToolFamilyNames()).toBeNull();

    vi.stubEnv('EBAY_MCP_TOOLS', 'all');
    expect(readToolFamilyNames()).toBeNull();
  });

  test('splits the family names on commas', () => {
    vi.stubEnv('EBAY_MCP_TOOLS', 'sell-inventory, sell-account,');

    expect(readToolFamilyNames()).toEqual(['sell-inventory', 'sell-account']);
  });
});

describe('readIsReadOnly', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test('reads true, false, and a missing setting', () => {
    vi.stubEnv('EBAY_READ_ONLY', 'true');
    expect(readIsReadOnly()).toBe(true);

    vi.stubEnv('EBAY_READ_ONLY', 'false');
    expect(readIsReadOnly()).toBe(false);

    vi.stubEnv('EBAY_READ_ONLY', undefined);
    expect(readIsReadOnly()).toBe(false);
  });

  test('rejects any other word', () => {
    vi.stubEnv('EBAY_READ_ONLY', 'yes');

    function readUnknownReadOnlyWord(): void {
      readIsReadOnly();
    }

    expect(readUnknownReadOnlyWord).toThrow(
      'EBAY_READ_ONLY must be true or false',
    );
  });
});

describe('EBAY_BUYER_LOCATION', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test('reads a country, with or without a postal code', () => {
    stubKeys();
    vi.stubEnv('EBAY_BUYER_LOCATION', 'country=US,zip=19406');
    expect(readCredentials().buyerLocation).toBe('country=US,zip=19406');

    vi.stubEnv('EBAY_BUYER_LOCATION', 'country=GB');
    expect(readCredentials().buyerLocation).toBe('country=GB');

    vi.stubEnv('EBAY_BUYER_LOCATION', 'country=GB,zip=SW1A 1AA');
    expect(readCredentials().buyerLocation).toBe('country=GB,zip=SW1A 1AA');

    vi.stubEnv('EBAY_BUYER_LOCATION', '');
    expect(readCredentials().buyerLocation).toBeNull();
  });

  test.each([
    'US',
    'country=usa',
    'country=US;zip=1',
    'country=US\r\nX: 1',
    'country=us',
    'zip=19406,country=US',
    'country=US,zip=',
    'country=US,zip=1234567890123',
    'country=US,zip=19_406',
    'country=US,zip=1,zip=2',
  ])('rejects %j', (buyerLocation) => {
    stubKeys();
    vi.stubEnv('EBAY_BUYER_LOCATION', buyerLocation);

    expect(readCredentials).toThrow('EBAY_BUYER_LOCATION must look like');
  });
});

describe('readLoginScopes', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test('returns null when the setting is missing or blank', () => {
    vi.stubEnv('EBAY_OAUTH_SCOPES', undefined);
    expect(readLoginScopes()).toBeNull();

    vi.stubEnv('EBAY_OAUTH_SCOPES', '  ');
    expect(readLoginScopes()).toBeNull();
  });

  test('splits on spaces and commas and drops repeats', () => {
    vi.stubEnv(
      'EBAY_OAUTH_SCOPES',
      'https://api.ebay.com/oauth/api_scope, https://api.ebay.com/oauth/api_scope/buy.offer.auction\nhttps://api.ebay.com/oauth/scope/sell.edelivery https://api.ebay.com/oauth/api_scope',
    );

    expect(readLoginScopes()).toEqual([
      'https://api.ebay.com/oauth/api_scope',
      'https://api.ebay.com/oauth/api_scope/buy.offer.auction',
      'https://api.ebay.com/oauth/scope/sell.edelivery',
    ]);
  });

  test.each([
    'http://api.ebay.com/oauth/api_scope',
    'https://api.ebay.com.evil/oauth/api_scope',
    'https://api.ebay.com/oauth/api_scope/buy.offer.auction&state=x',
    'buy.offer.auction',
    'https://api.ebay.com/oauth/api_scope/',
    'https://api.ebay.com/oauth/scope',
    'https://api.ebay.com/oauth/api_scope/Sell.Item',
  ])('rejects %s', (scope) => {
    vi.stubEnv('EBAY_OAUTH_SCOPES', scope);

    expect(readLoginScopes).toThrow(
      'EBAY_OAUTH_SCOPES must list eBay scope URLs',
    );
  });
});
