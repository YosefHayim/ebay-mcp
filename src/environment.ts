import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import process from 'node:process';

declare global {
  namespace NodeJS {
    interface ProcessEnv {
      EBAY_CLIENT_ID?: string;
      EBAY_CLIENT_SECRET?: string;
      EBAY_ENVIRONMENT?: string;
      EBAY_USER_REFRESH_TOKEN?: string;
      EBAY_MARKETPLACE_ID?: string;
      EBAY_CONTENT_LANGUAGE?: string;
      EBAY_RU_NAME?: string;
      EBAY_SIGNING_KEY_JWE?: string;
      EBAY_SIGNING_PRIVATE_KEY?: string;
      EBAY_DOWNLOAD_FOLDER?: string;
    }
  }
}

export interface EbayCredentials {
  clientId: string;
  clientSecret: string;
  site: 'sandbox' | 'production';
  refreshToken: string | null;
  marketplaceId: string;
  contentLanguage: string;
}

export interface SigningKey {
  jwe: string;
  privateKey: string;
}

export const SETTINGS_FILE_PATH = '.env';

// Matches a double quote or a line break, which would end a quoted setting early.
const UNSAFE_SECRET_PATTERN = /["\r\n]/;

/** Loads .env from the current folder. Values already set win over the file. */
export function loadSettingsFile(): void {
  const hasSettingsFile = existsSync(SETTINGS_FILE_PATH);

  if (hasSettingsFile) {
    process.loadEnvFile(SETTINGS_FILE_PATH);
  }
}

export function readCredentials(): EbayCredentials {
  const clientId = process.env.EBAY_CLIENT_ID ?? '';
  const isClientIdMissing = clientId == '';

  if (isClientIdMissing) {
    throw new Error('EBAY_CLIENT_ID is missing');
  }

  const clientSecret = process.env.EBAY_CLIENT_SECRET ?? '';
  const isClientSecretMissing = clientSecret == '';

  if (isClientSecretMissing) {
    throw new Error('EBAY_CLIENT_SECRET is missing');
  }

  const refreshTokenSetting = process.env.EBAY_USER_REFRESH_TOKEN ?? '';
  const hasRefreshToken = refreshTokenSetting != '';
  let refreshToken: string | null = null;

  if (hasRefreshToken) {
    refreshToken = refreshTokenSetting;
  }

  const marketplaceId = process.env.EBAY_MARKETPLACE_ID ?? 'EBAY_US';
  const contentLanguage = process.env.EBAY_CONTENT_LANGUAGE ?? 'en-US';
  const siteName = process.env.EBAY_ENVIRONMENT ?? 'sandbox';
  const isSandbox = siteName == 'sandbox';

  if (isSandbox) {
    return {
      clientId,
      clientSecret,
      site: 'sandbox',
      refreshToken,
      marketplaceId,
      contentLanguage,
    };
  }

  const isProduction = siteName == 'production';

  if (!isProduction) {
    throw new Error('EBAY_ENVIRONMENT must be sandbox or production');
  }

  return {
    clientId,
    clientSecret,
    site: 'production',
    refreshToken,
    marketplaceId,
    contentLanguage,
  };
}

export function readSigningKey(): SigningKey | null {
  const jwe = process.env.EBAY_SIGNING_KEY_JWE ?? '';
  const privateKey = process.env.EBAY_SIGNING_PRIVATE_KEY ?? '';
  const hasJwe = jwe != '';
  const hasPrivateKey = privateKey != '';

  if (hasJwe && hasPrivateKey) {
    return { jwe, privateKey };
  }

  if (hasJwe || hasPrivateKey) {
    throw new Error(
      'Set both EBAY_SIGNING_KEY_JWE and EBAY_SIGNING_PRIVATE_KEY, or neither',
    );
  }

  return null;
}

export function readDownloadFolder(): string | null {
  const downloadFolder = process.env.EBAY_DOWNLOAD_FOLDER ?? '';
  const isDownloadFolderMissing = downloadFolder == '';

  if (isDownloadFolderMissing) {
    return null;
  }

  return downloadFolder;
}

export function readRuName(): string {
  const ruName = process.env.EBAY_RU_NAME ?? '';
  const isRuNameMissing = ruName == '';

  if (isRuNameMissing) {
    throw new Error('EBAY_RU_NAME is missing');
  }

  return ruName;
}

/** Writes each secret as NAME="secret", replacing a line that already sets it. */
export function saveSettings(
  filePath: string,
  secretsByName: Record<string, string>,
): void {
  let settingsLines: string[] = [];
  const hasSettingsFile = existsSync(filePath);

  if (hasSettingsFile) {
    settingsLines = readFileSync(filePath, 'utf8').trimEnd().split('\n');
  }

  for (const [settingName, secret] of Object.entries(secretsByName)) {
    const isUnsafeSecret = UNSAFE_SECRET_PATTERN.test(secret);

    if (isUnsafeSecret) {
      throw new Error(
        `${settingName} cannot be saved: it has a quote or a line break`,
      );
    }

    const settingLine = `${settingName}="${secret}"`;

    function isSettingLine(line: string): boolean {
      return line.startsWith(`${settingName}=`);
    }

    const settingLineIndex = settingsLines.findIndex(isSettingLine);
    const hasSettingLine = settingLineIndex != -1;

    if (hasSettingLine) {
      settingsLines[settingLineIndex] = settingLine;
    } else {
      settingsLines.push(settingLine);
    }

    process.env[settingName] = secret;
  }

  writeFileSync(filePath, `${settingsLines.join('\n')}\n`, { mode: 0o600 });
}
