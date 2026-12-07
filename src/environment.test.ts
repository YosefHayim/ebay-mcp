import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
  readCredentials,
  readSigningKey,
  saveSettings,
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

    function read(): void {
      readCredentials();
    }

    expect(read).toThrow('EBAY_CLIENT_ID is missing');
  });

  test('rejects a missing client secret', () => {
    stubKeys();
    vi.stubEnv('EBAY_CLIENT_SECRET', '');

    function read(): void {
      readCredentials();
    }

    expect(read).toThrow('EBAY_CLIENT_SECRET is missing');
  });

  test('rejects an unknown site', () => {
    stubKeys();
    vi.stubEnv('EBAY_ENVIRONMENT', 'staging');

    function read(): void {
      readCredentials();
    }

    expect(read).toThrow('EBAY_ENVIRONMENT must be sandbox or production');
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

    function read(): void {
      readSigningKey();
    }

    expect(read).toThrow('Set both EBAY_SIGNING_KEY_JWE');
  });
});

describe('saveSettings', () => {
  let settingsPath = '';

  beforeEach(async () => {
    const workFolder = await mkdtemp(path.join(tmpdir(), 'ebay-mcp-'));
    settingsPath = path.join(workFolder, 'test.settings');
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await rm(path.dirname(settingsPath), { recursive: true, force: true });
  });

  test('replaces a saved line, adds a new one, and keeps the rest', async () => {
    stubKeys();
    vi.stubEnv('EBAY_USER_REFRESH_TOKEN', undefined);
    vi.stubEnv('EBAY_SIGNING_KEY_JWE', undefined);
    await writeFile(
      settingsPath,
      '# eBay keys\nEBAY_CLIENT_ID=client-id\nEBAY_USER_REFRESH_TOKEN=\n',
    );

    saveSettings(settingsPath, {
      EBAY_USER_REFRESH_TOKEN: 'v^1.1#i^1#r^1',
      EBAY_SIGNING_KEY_JWE: 'jwe',
    });

    expect(await readFile(settingsPath, 'utf8')).toBe(
      '# eBay keys\nEBAY_CLIENT_ID=client-id\nEBAY_USER_REFRESH_TOKEN="v^1.1#i^1#r^1"\nEBAY_SIGNING_KEY_JWE="jwe"\n',
    );
    expect(readCredentials().refreshToken).toBe('v^1.1#i^1#r^1');
  });

  test('saves a token that Node reads back whole', () => {
    stubKeys();
    saveSettings(settingsPath, { EBAY_USER_REFRESH_TOKEN: 'v^1.1#i^1#r^1' });
    vi.stubEnv('EBAY_USER_REFRESH_TOKEN', undefined);
    process.loadEnvFile(settingsPath);

    expect(readCredentials().refreshToken).toBe('v^1.1#i^1#r^1');
  });

  test('rejects a secret with a quote', () => {
    function save(): void {
      saveSettings(settingsPath, { EBAY_SIGNING_KEY_JWE: 'a"b' });
    }

    expect(save).toThrow('EBAY_SIGNING_KEY_JWE cannot be saved');
  });
});
