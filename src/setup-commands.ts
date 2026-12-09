import { spawn } from 'node:child_process';
import { Buffer } from 'node:buffer';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import path from 'node:path';
import process from 'node:process';
import { createInterface } from 'node:readline/promises';
import { object, prettifyError, string } from 'zod';

import { createSignInUrl } from './ebay/ebay-access-token.js';
import type { EbayClient } from './ebay/ebay-client.js';
import { cleanEbayErrorMessage } from './ebay/ebay-error-message.js';
import {
  type EbayCredentials,
  readDownloadFolder,
  readLoginScopes,
  readRuName,
  readSigningKey,
  readWindowsFolder,
} from './environment.js';
import { saveSettings } from './settings-file.js';

const RATE_LIMIT_PATH = '/developer/analytics/v1_beta/rate_limit/';
const USER_RATE_LIMIT_PATH = '/developer/analytics/v1_beta/user_rate_limit/';

const createdSigningKeySchema = object({
  jwe: string().min(1),
  privateKey: string().min(1),
});

/** The program that opens an address in the default browser, and what it is given. */
export interface BrowserOpener {
  program: string;
  programArguments: string[];
}

/**
 * Picks how to open the address on this platform, or null when it should only be printed.
 * Only https addresses are opened. On Windows the address goes straight to rundll32,
 * not through cmd, so characters such as & in it are never read as commands.
 */
export function pickBrowserOpener(
  address: URL,
  platform: NodeJS.Platform,
  windowsFolder: string | null,
): BrowserOpener | null {
  const isHttps = address.protocol == 'https:';

  if (!isHttps) {
    return null;
  }

  const isMac = platform == 'darwin';

  if (isMac) {
    return { program: 'open', programArguments: [address.href] };
  }

  const isWindows = platform == 'win32';

  if (!isWindows) {
    return { program: 'xdg-open', programArguments: [address.href] };
  }

  const isWindowsFolderMissing = windowsFolder == null;

  if (isWindowsFolderMissing) {
    return null;
  }

  return {
    program: path.win32.join(windowsFolder, 'System32', 'rundll32.exe'),
    programArguments: ['url.dll,FileProtocolHandler', address.href],
  };
}

function openInBrowser(address: URL): void {
  const browserOpener = pickBrowserOpener(
    address,
    process.platform,
    readWindowsFolder(),
  );
  const isOpenerMissing = browserOpener == null;

  if (isOpenerMissing) {
    return;
  }

  const browser = spawn(browserOpener.program, browserOpener.programArguments, {
    detached: true,
    stdio: 'ignore',
  });

  // The address is printed too, so a missing opener only means one more click.
  function ignoreOpenFailure(): void {
    // Nothing to do: the printed address still works.
  }

  browser.on('error', ignoreOpenFailure);
  browser.unref();
}

function pickFailureReason(error: unknown): string {
  const isError = error instanceof Error;

  if (isError) {
    return cleanEbayErrorMessage(error.message);
  }

  return 'unknown failure';
}

/**
 * Returns the sign-in code from the address eBay sent the seller to.
 * Throws unless the address carries the same state this sign-in sent, so a code from
 * someone else's sign-in link cannot be pasted in to tie this server to their account.
 */
export function pickSignInCode(
  signedInAddress: string,
  signInState: string,
): string {
  const addressFields = new URL(signedInAddress.trim()).searchParams;
  const returnedState = addressFields.get('state');
  const hasReturnedState = returnedState != null;
  let isSameState = false;

  if (hasReturnedState) {
    const returnedStateBytes = Buffer.from(returnedState);
    const expectedStateBytes = Buffer.from(signInState);
    const isSameLength = returnedStateBytes.length == expectedStateBytes.length;
    isSameState =
      isSameLength && timingSafeEqual(returnedStateBytes, expectedStateBytes);
  }

  if (!isSameState) {
    throw new Error(
      'The pasted address is not from this sign-in. Run ebay-mcp login again and paste the address it leads to.',
    );
  }

  const authorizationCode = addressFields.get('code');
  const isCodeMissing = authorizationCode == null || authorizationCode == '';

  if (isCodeMissing) {
    throw new Error('The pasted address has no code. Copy the whole address.');
  }

  return authorizationCode;
}

async function askForSignedInAddress(): Promise<string> {
  const terminal = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    return await terminal.question('Paste the address eBay sent you to: ');
  } finally {
    terminal.close();
  }
}

/** @see https://developer.ebay.com/api-docs/developer/key-management/resources/signing_key/methods/createSigningKey */
async function createSigningKey(
  client: EbayClient,
  settingsFilePath: string,
): Promise<void> {
  const createdKey = await client.sendRequest({
    method: 'POST',
    path: '/developer/key_management/v1/signing_key',
    tokenKind: 'application',
    host: 'apiz',
    document: { signingKeyCipher: 'ED25519' },
  });
  const checkedKey = createdSigningKeySchema.safeParse(createdKey);

  if (!checkedKey.success) {
    throw new Error(prettifyError(checkedKey.error));
  }

  saveSettings(settingsFilePath, {
    EBAY_SIGNING_KEY_JWE: checkedKey.data.jwe,
    EBAY_SIGNING_PRIVATE_KEY: checkedKey.data.privateKey,
  });
  console.log(`Saved a new signing key to ${settingsFilePath}.`);
}

/** Signs the seller in once and saves the refresh token the server renews from. */
export async function signInSeller(
  client: EbayClient,
  credentials: EbayCredentials,
  settingsFilePath: string,
): Promise<void> {
  const ruName = readRuName();
  const signInState = randomBytes(32).toString('base64url');
  const signInUrl = createSignInUrl(
    credentials,
    ruName,
    signInState,
    readLoginScopes(),
  );

  console.log(`Sign in to eBay in your browser:\n${signInUrl.href}\n`);
  openInBrowser(signInUrl);

  const signedInAddress = await askForSignedInAddress();
  const authorizationCode = pickSignInCode(signedInAddress, signInState);

  const refreshToken = await client.exchangeAuthorizationCode(
    authorizationCode,
    ruName,
  );

  saveSettings(settingsFilePath, { EBAY_USER_REFRESH_TOKEN: refreshToken });
  console.log(`Saved your eBay sign-in to ${settingsFilePath}.`);

  const hasSigningKey = readSigningKey() != null;

  if (!hasSigningKey) {
    await createSigningKey(client, settingsFilePath);
  }
}

/** Checks the app keys, seller sign-in, signing key and download folder, without printing any secret. Returns false when a check fails. */
export async function checkSetup(
  client: EbayClient,
  credentials: EbayCredentials,
  settingsFilePath: string,
): Promise<boolean> {
  let isHealthy = true;

  console.log(`eBay site: ${credentials.site}`);
  console.log(`settings file: ${settingsFilePath}`);

  try {
    await client.sendRequest({
      method: 'GET',
      path: RATE_LIMIT_PATH,
      tokenKind: 'application',
    });
    console.log('ok    app keys work');
  } catch (error) {
    isHealthy = false;
    console.log('fail  app keys were refused');
    console.error(pickFailureReason(error));
  }

  const hasRefreshToken = credentials.refreshToken != null;

  if (hasRefreshToken) {
    try {
      await client.sendRequest({
        method: 'GET',
        path: USER_RATE_LIMIT_PATH,
        tokenKind: 'user',
      });
      console.log('ok    seller sign-in works');
    } catch (error) {
      isHealthy = false;
      console.log('fail  seller sign-in was refused; run ebay-mcp login');
      console.error(pickFailureReason(error));
    }
  } else {
    console.log('skip  no seller sign-in yet; run ebay-mcp login');
  }

  const hasSigningKey = readSigningKey() != null;

  if (hasSigningKey) {
    console.log('ok    signing key is set');
  } else {
    console.log('skip  no signing key; only EU and UK sellers need one');
  }

  const hasDownloadFolder = readDownloadFolder() != null;

  if (hasDownloadFolder) {
    console.log('ok    download folder is set');
  } else {
    console.log('skip  EBAY_DOWNLOAD_FOLDER is not set; downloads are off');
  }

  return isHealthy;
}
