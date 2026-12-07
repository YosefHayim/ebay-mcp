import { spawn } from 'node:child_process';
import process from 'node:process';
import { createInterface } from 'node:readline/promises';
import { object, prettifyError, string } from 'zod';

import { createSignInUrl } from './ebay/ebay-access-token.js';
import type { EbayClient } from './ebay/ebay-client.js';
import { cleanEbayErrorMessage } from './ebay/ebay-error-message.js';
import {
  type EbayCredentials,
  readDownloadFolder,
  readRuName,
  readSigningKey,
} from './environment.js';
import { saveSettings } from './settings-file.js';

const RATE_LIMIT_PATH = '/developer/analytics/v1_beta/rate_limit/';
const USER_RATE_LIMIT_PATH = '/developer/analytics/v1_beta/user_rate_limit/';

const createdSigningKeySchema = object({
  jwe: string().min(1),
  privateKey: string().min(1),
});

function openInBrowser(address: URL): void {
  let opener = 'xdg-open';
  let openerArguments = [address.href];

  const isMac = process.platform == 'darwin';
  const isWindows = process.platform == 'win32';

  if (isMac) {
    opener = 'open';
  }

  if (isWindows) {
    opener = 'cmd';
    openerArguments = ['/c', 'start', '', address.href];
  }

  const browser = spawn(opener, openerArguments, {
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
  const signInUrl = createSignInUrl(credentials, ruName);

  console.log(`Sign in to eBay in your browser:\n${signInUrl.href}\n`);
  openInBrowser(signInUrl);

  const signedInAddress = await askForSignedInAddress();
  const authorizationCode = new URL(signedInAddress.trim()).searchParams.get(
    'code',
  );
  const isCodeMissing = authorizationCode == null;

  if (isCodeMissing) {
    throw new Error('The pasted address has no code. Copy the whole address.');
  }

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
