import { describe, expect, test } from 'vitest';

import { pickBrowserOpener, pickSignInCode } from './setup-commands.js';

const SIGN_IN_STATE = 'state-from-this-sign-in';

describe('pickSignInCode', () => {
  test('returns the code when the state matches this sign-in', () => {
    const signedInAddress = `https://example.com/accepted?state=${SIGN_IN_STATE}&code=v%5E1.1&expires_in=299`;

    expect(pickSignInCode(`  ${signedInAddress}\n`, SIGN_IN_STATE)).toBe(
      'v^1.1',
    );
  });

  test.each([
    ['no state', 'https://example.com/accepted?code=abc'],
    ['another state', 'https://example.com/accepted?state=other&code=abc'],
    ['an empty state', 'https://example.com/accepted?state=&code=abc'],
  ])('refuses an address with %s', (_caseName, signedInAddress) => {
    function pickForeignCode(): void {
      pickSignInCode(signedInAddress, SIGN_IN_STATE);
    }

    expect(pickForeignCode).toThrow(
      'The pasted address is not from this sign-in',
    );
  });

  test('refuses an address with the right state but no code', () => {
    function pickMissingCode(): void {
      pickSignInCode(
        `https://example.com/accepted?state=${SIGN_IN_STATE}`,
        SIGN_IN_STATE,
      );
    }

    expect(pickMissingCode).toThrow('The pasted address has no code');
  });
});

describe('pickBrowserOpener', () => {
  const signInUrl = new URL(
    'https://auth.ebay.com/oauth2/authorize?client_id=a&scope=b c&state=s',
  );

  test('hands the address to rundll32 on Windows, not to cmd', () => {
    expect(pickBrowserOpener(signInUrl, 'win32', 'C:\\Windows')).toEqual({
      program: 'C:\\Windows\\System32\\rundll32.exe',
      programArguments: ['url.dll,FileProtocolHandler', signInUrl.href],
    });
  });

  test('opens nothing on Windows when the Windows folder is unknown', () => {
    expect(pickBrowserOpener(signInUrl, 'win32', null)).toBeNull();
  });

  test('uses open on macOS and xdg-open elsewhere', () => {
    expect(pickBrowserOpener(signInUrl, 'darwin', null)?.program).toBe('open');
    expect(pickBrowserOpener(signInUrl, 'linux', null)?.program).toBe(
      'xdg-open',
    );
  });

  test('opens only https addresses', () => {
    const fileUrl = new URL('file:///etc/passwd');

    expect(pickBrowserOpener(fileUrl, 'darwin', null)).toBeNull();
  });
});
