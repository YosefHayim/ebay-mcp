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
      EBAY_MCP_SETTINGS_FILE?: string;
      EBAY_BUYER_LOCATION?: string;
      EBAY_OAUTH_SCOPES?: string;
      SystemRoot?: string;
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
  /** EBAY_BUYER_LOCATION, such as country=US,zip=19406, or null when it is not set. */
  buyerLocation: string | null;
}

export interface SigningKey {
  jwe: string;
  privateKey: string;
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
  const buyerLocation = readBuyerLocation();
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
      buyerLocation,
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
    buyerLocation,
  };
}

// Matches country=US or country=US,zip=19406: a two-letter country code, then an optional postal code.
const BUYER_LOCATION_PATTERN = /^country=[A-Z]{2}(,zip=[A-Za-z0-9 -]{1,12})?$/u;

function readBuyerLocation(): string | null {
  const buyerLocation = process.env.EBAY_BUYER_LOCATION ?? '';
  const isBuyerLocationMissing = buyerLocation == '';

  if (isBuyerLocationMissing) {
    return null;
  }

  const isBuyerLocationValid = BUYER_LOCATION_PATTERN.test(buyerLocation);

  if (!isBuyerLocationValid) {
    throw new Error(
      'EBAY_BUYER_LOCATION must look like country=US or country=US,zip=19406',
    );
  }

  return buyerLocation;
}

// Matches an eBay OAuth scope: https://api.ebay.com/oauth/api_scope, a scope under it, or one under /oauth/scope/.
const OAUTH_SCOPE_PATTERN =
  /^https:\/\/api\.ebay\.com\/oauth\/(?:api_scope(?:\/[a-z0-9._-]+)?|scope\/[a-z0-9._-]+)$/u;

/** The scopes EBAY_OAUTH_SCOPES lists for login, or null to ask for the default scopes. */
export function readLoginScopes(): string[] | null {
  const scopeList = process.env.EBAY_OAUTH_SCOPES ?? '';
  const isScopeListMissing = scopeList.trim() == '';

  if (isScopeListMissing) {
    return null;
  }

  // Splits on spaces and commas, as the Developer Portal lists scopes one per line.
  const listingScopes = scopeList
    .split(/[\s,]+/u)
    .filter(function isScopeGiven(scope) {
      return scope != '';
    });

  for (const scope of listingScopes) {
    const isEbayScope = OAUTH_SCOPE_PATTERN.test(scope);

    if (!isEbayScope) {
      throw new Error(
        `EBAY_OAUTH_SCOPES must list eBay scope URLs such as https://api.ebay.com/oauth/api_scope/buy.offer.auction, got ${scope}`,
      );
    }
  }

  return [...new Set(listingScopes)];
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

/** The Windows folder, such as C:\\Windows, or null when Windows does not say. */
export function readWindowsFolder(): string | null {
  const windowsFolder = process.env.SystemRoot ?? '';
  const isWindowsFolderMissing = windowsFolder == '';

  if (isWindowsFolderMissing) {
    return null;
  }

  return windowsFolder;
}

export function readRuName(): string {
  const ruName = process.env.EBAY_RU_NAME ?? '';
  const isRuNameMissing = ruName == '';

  if (isRuNameMissing) {
    throw new Error('EBAY_RU_NAME is missing');
  }

  return ruName;
}
