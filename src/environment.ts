import path from 'node:path';
import process from 'node:process';

import {
  DIGITS,
  hasOnlyCharacters,
  LOWERCASE_LETTERS,
  UPPERCASE_LETTERS,
} from './characters.js';
import { isEbayScope } from './ebay/sign-in/oauth-scopes.js';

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

  if (clientId == '') {
    throw new Error('EBAY_CLIENT_ID is missing');
  }

  const clientSecret = process.env.EBAY_CLIENT_SECRET ?? '';

  if (clientSecret == '') {
    throw new Error('EBAY_CLIENT_SECRET is missing');
  }

  return {
    clientId,
    clientSecret,
    buyerLocation: readBuyerLocation(),
    site: readSite(),
    refreshToken: readSellerRefreshToken(),
    marketplaceId: process.env.EBAY_MARKETPLACE_ID ?? 'EBAY_US',
    contentLanguage: process.env.EBAY_CONTENT_LANGUAGE ?? 'en-US',
  };
}

function readSite(): EbayCredentials['site'] {
  const siteName = process.env.EBAY_ENVIRONMENT ?? 'sandbox';

  if (siteName != 'sandbox' && siteName != 'production') {
    throw new Error('EBAY_ENVIRONMENT must be sandbox or production');
  }

  return siteName;
}

function readSellerRefreshToken(): string | null {
  const refreshToken = process.env.EBAY_USER_REFRESH_TOKEN ?? '';

  if (refreshToken == '') {
    return null;
  }

  return refreshToken;
}

/** True for country= and a two-letter country code, such as country=US. */
function isCountryField(locationField: string): boolean {
  const countryCode = locationField.slice('country='.length);

  return (
    locationField.startsWith('country=') &&
    countryCode.length == 2 &&
    hasOnlyCharacters(countryCode, UPPERCASE_LETTERS)
  );
}

/** True for zip= and a postal code of up to 12 characters, such as zip=19406. */
function isPostalCodeField(locationField: string): boolean {
  const postalCode = locationField.slice('zip='.length);
  const postalCodeCharacters = `${UPPERCASE_LETTERS}${LOWERCASE_LETTERS}${DIGITS} -`;

  return (
    locationField.startsWith('zip=') &&
    postalCode != '' &&
    postalCode.length <= 12 &&
    hasOnlyCharacters(postalCode, postalCodeCharacters)
  );
}

/** True for country=US or country=US,zip=19406. */
function isBuyerLocation(buyerLocation: string): boolean {
  const [countryField = '', ...fieldsAfterCountry] = buyerLocation.split(',');

  return (
    isCountryField(countryField) &&
    fieldsAfterCountry.length <= 1 &&
    fieldsAfterCountry.every(isPostalCodeField)
  );
}

function readBuyerLocation(): string | null {
  const buyerLocation = process.env.EBAY_BUYER_LOCATION ?? '';

  if (buyerLocation == '') {
    return null;
  }

  if (!isBuyerLocation(buyerLocation)) {
    throw new Error(
      'EBAY_BUYER_LOCATION must look like country=US or country=US,zip=19406',
    );
  }

  return buyerLocation;
}

/** The Developer Portal lists scopes one per line, and people also separate them with commas or spaces. */
function splitScopeList(scopeList: string): string[] {
  const scopesWithSpacesBetween = Array.from(scopeList)
    .map(function turnSeparatorIntoSpace(character) {
      if (character == ',' || character.trim() == '') {
        return ' ';
      }

      return character;
    })
    .join('');

  return scopesWithSpacesBetween
    .split(' ')
    .filter(function isScopeGiven(scope) {
      return scope != '';
    });
}

/** The scopes EBAY_OAUTH_SCOPES lists for login, or null to ask for the default scopes. */
export function readLoginScopes(): string[] | null {
  const scopeList = process.env.EBAY_OAUTH_SCOPES ?? '';

  if (scopeList.trim() == '') {
    return null;
  }

  const requestedScopes = splitScopeList(scopeList);

  for (const scope of requestedScopes) {
    if (!isEbayScope(scope)) {
      throw new Error(
        `EBAY_OAUTH_SCOPES must list eBay scope URLs such as https://api.ebay.com/oauth/api_scope/buy.offer.auction, got ${scope}`,
      );
    }
  }

  return [...new Set(requestedScopes)];
}

export function readSigningKey(): SigningKey | null {
  const jwe = process.env.EBAY_SIGNING_KEY_JWE ?? '';
  const privateKey = process.env.EBAY_SIGNING_PRIVATE_KEY ?? '';

  if (jwe == '' && privateKey == '') {
    return null;
  }

  if (jwe == '' || privateKey == '') {
    throw new Error(
      'Set both EBAY_SIGNING_KEY_JWE and EBAY_SIGNING_PRIVATE_KEY, or neither',
    );
  }

  return { jwe, privateKey };
}

export function readDownloadFolder(): string | null {
  const downloadFolder = process.env.EBAY_DOWNLOAD_FOLDER ?? '';

  if (downloadFolder == '') {
    return null;
  }

  return downloadFolder;
}

/** Lists the absolute folders upload tools may read from. Empty means uploads are off. */
export function readUploadFolders(): string[] {
  const folderList = process.env.EBAY_MCP_MEDIA_DIRS ?? '';
  const uploadFolders = folderList
    .split(path.delimiter)
    .map(function trimFolder(folder) {
      return folder.trim();
    })
    .filter(function isFolderGiven(folder) {
      return folder != '';
    });

  for (const uploadFolder of uploadFolders) {
    if (!path.isAbsolute(uploadFolder)) {
      throw new Error(
        `EBAY_MCP_MEDIA_DIRS must list absolute folders, got ${uploadFolder}`,
      );
    }
  }

  return uploadFolders;
}

/** Lists the tool families named in EBAY_MCP_TOOLS, or null to keep the default families. */
export function readToolFamilyNames(): string[] | null {
  const familyList = process.env.EBAY_MCP_TOOLS ?? '';

  if (familyList == '' || familyList == 'all') {
    return null;
  }

  return familyList
    .split(',')
    .map(function trimFamilyName(familyName) {
      return familyName.trim();
    })
    .filter(function isFamilyNameGiven(familyName) {
      return familyName != '';
    });
}

/** True when EBAY_READ_ONLY=true asks for read tools only. */
export function readIsReadOnly(): boolean {
  const readOnlySetting = process.env.EBAY_READ_ONLY ?? '';

  if (readOnlySetting == 'true') {
    return true;
  }

  if (readOnlySetting == '' || readOnlySetting == 'false') {
    return false;
  }

  throw new Error('EBAY_READ_ONLY must be true or false');
}

/** The Windows folder, such as C:\\Windows, or null when Windows does not say. */
export function readWindowsFolder(): string | null {
  const windowsFolder = process.env.SystemRoot ?? '';

  if (windowsFolder == '') {
    return null;
  }

  return windowsFolder;
}

export function readRuName(): string {
  const ruName = process.env.EBAY_RU_NAME ?? '';

  if (ruName == '') {
    throw new Error('EBAY_RU_NAME is missing');
  }

  return ruName;
}
