import { spawn } from 'node:child_process';
import { Buffer } from 'node:buffer';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import path from 'node:path';
import process from 'node:process';
import { createInterface } from 'node:readline/promises';
import { object, prettifyError, string } from 'zod';

import { createSignInUrl } from './ebay/access-token.js';
import type { EbayClient } from './ebay/client.js';
import { cleanEbayErrorMessage } from './ebay/error-message.js';
import {
  type EbayCredentials,
  readDownloadFolder,
  readLoginScopes,
  readRuName,
  readSigningKey,
  readWindowsFolder,
} from './environment.js';
import { saveSettings } from './settings-file.js';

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
  if (address.protocol != 'https:') {
    return null;
  }

  if (platform == 'darwin') {
    return { program: 'open', programArguments: [address.href] };
  }

  if (platform != 'win32') {
    return { program: 'xdg-open', programArguments: [address.href] };
  }

  if (windowsFolder == null) {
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

  if (browserOpener == null) {
    return;
  }

  const browser = spawn(browserOpener.program, browserOpener.programArguments, {
    detached: true,
    stdio: 'ignore',
  });

  browser.on('error', function ignoreOpenFailure() {
    // The address is printed too, so a missing opener only means one more click.
  });
  browser.unref();
}

function readFailureReason(error: unknown): string {
  if (error instanceof Error) {
    return cleanEbayErrorMessage(error.message);
  }

  return 'unknown failure';
}

/** Compares in constant time, so the wait does not give away how much of the state was right. */
function isSameState(returnedState: string, signInState: string): boolean {
  const returnedStateBytes = Buffer.from(returnedState);
  const expectedStateBytes = Buffer.from(signInState);

  return (
    returnedStateBytes.length == expectedStateBytes.length &&
    timingSafeEqual(returnedStateBytes, expectedStateBytes)
  );
}

/**
 * Returns the sign-in code from the address eBay sent the seller to.
 * Throws unless the address carries the same state this sign-in sent, so a code from
 * someone else's sign-in link cannot be pasted in to tie this server to their account.
 */
export function readSignInCode(
  signedInAddress: string,
  signInState: string,
): string {
  const addressFields = new URL(signedInAddress.trim()).searchParams;
  const returnedState = addressFields.get('state');

  if (returnedState == null || !isSameState(returnedState, signInState)) {
    throw new Error(
      'The pasted address is not from this sign-in. Run ebay-mcp login again and paste the address it leads to.',
    );
  }

  const authorizationCode = addressFields.get('code');

  if (authorizationCode == null || authorizationCode == '') {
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
async function saveNewSigningKey(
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
  const signInUrl = createSignInUrl({
    credentials,
    ruName,
    signInState,
    chosenScopes: readLoginScopes(),
  });

  console.log(`Sign in to eBay in your browser:\n${signInUrl.href}\n`);
  openInBrowser(signInUrl);

  const signedInAddress = await askForSignedInAddress();
  const authorizationCode = readSignInCode(signedInAddress, signInState);

  const refreshToken = await client.exchangeAuthorizationCode(
    authorizationCode,
    ruName,
  );

  saveSettings(settingsFilePath, { EBAY_USER_REFRESH_TOKEN: refreshToken });
  console.log(`Saved your eBay sign-in to ${settingsFilePath}.`);

  if (readSigningKey() == null) {
    await saveNewSigningKey(client, settingsFilePath);
  }
}

/** Prints whether eBay accepts the app keys, and returns false when it refuses them. */
async function checkAppKeys(client: EbayClient): Promise<boolean> {
  try {
    await client.sendRequest({
      method: 'GET',
      path: '/developer/analytics/v1_beta/rate_limit/',
      tokenKind: 'application',
    });
  } catch (error) {
    console.log('fail  app keys were refused');
    console.error(readFailureReason(error));
    return false;
  }

  console.log('ok    app keys work');
  return true;
}

/** Prints whether eBay accepts the seller, and returns false when it refuses. No sign-in yet is not a failure. */
async function checkSellerSignIn(
  client: EbayClient,
  credentials: EbayCredentials,
): Promise<boolean> {
  if (credentials.refreshToken == null) {
    console.log('skip  no seller sign-in yet; run ebay-mcp login');
    return true;
  }

  try {
    await client.sendRequest({
      method: 'GET',
      path: '/developer/analytics/v1_beta/user_rate_limit/',
      tokenKind: 'user',
    });
  } catch (error) {
    console.log('fail  seller sign-in was refused; run ebay-mcp login');
    console.error(readFailureReason(error));
    return false;
  }

  console.log('ok    seller sign-in works');
  return true;
}

/** Checks the app keys, seller sign-in, signing key and download folder, without printing any secret. Returns false when a check fails. */
export async function checkSetup(
  client: EbayClient,
  credentials: EbayCredentials,
  settingsFilePath: string,
): Promise<boolean> {
  console.log(`eBay site: ${credentials.site}`);
  console.log(`settings file: ${settingsFilePath}`);

  const areAppKeysAccepted = await checkAppKeys(client);
  const isSellerAccepted = await checkSellerSignIn(client, credentials);

  if (readSigningKey() == null) {
    console.log('skip  no signing key; only EU and UK sellers need one');
  } else {
    console.log('ok    signing key is set');
  }

  if (readDownloadFolder() == null) {
    console.log('skip  EBAY_DOWNLOAD_FOLDER is not set; downloads are off');
  } else {
    console.log('ok    download folder is set');
  }

  return areAppKeysAccepted && isSellerAccepted;
}
