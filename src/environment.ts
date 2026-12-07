import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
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
      EBAY_MCP_TOOLS?: string;
      EBAY_READ_ONLY?: string;
      EBAY_MCP_MEDIA_DIRS?: string;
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

/** Lists the absolute folders upload tools may read from. Empty means uploads are off. */
export function readUploadFolders(): string[] {
  const folderList = process.env.EBAY_MCP_MEDIA_DIRS ?? '';
  const listingUploadFolders = folderList
    .split(path.delimiter)
    .map(function trimFolder(folder) {
      return folder.trim();
    })
    .filter(function isFolderGiven(folder) {
      return folder != '';
    });

  for (const uploadFolder of listingUploadFolders) {
    const isAbsoluteFolder = path.isAbsolute(uploadFolder);

    if (!isAbsoluteFolder) {
      throw new Error(
        `EBAY_MCP_MEDIA_DIRS must list absolute folders, got ${uploadFolder}`,
      );
    }
  }

  return listingUploadFolders;
}

/** Lists the tool families named in EBAY_MCP_TOOLS, or null to keep every family. */
export function readToolFamilyNames(): string[] | null {
  const familyList = process.env.EBAY_MCP_TOOLS ?? '';
  const isEveryFamily = familyList == '' || familyList == 'all';

  if (isEveryFamily) {
    return null;
  }

  const listingFamilyNames = familyList
    .split(',')
    .map(function trimFamilyName(familyName) {
      return familyName.trim();
    })
    .filter(function isFamilyNameGiven(familyName) {
      return familyName != '';
    });

  return listingFamilyNames;
}

/** True when EBAY_READ_ONLY=true asks for read tools only. */
export function readIsReadOnly(): boolean {
  const readOnlySetting = process.env.EBAY_READ_ONLY ?? '';
  const isReadOnly = readOnlySetting == 'true';
  const isReadWrite = readOnlySetting == '' || readOnlySetting == 'false';

  if (isReadOnly) {
    return true;
  }

  if (isReadWrite) {
    return false;
  }

  throw new Error('EBAY_READ_ONLY must be true or false');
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
    // A quote or a line break would end the quoted setting early.
    const isUnsafeSecret =
      secret.includes('"') || secret.includes('\r') || secret.includes('\n');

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
