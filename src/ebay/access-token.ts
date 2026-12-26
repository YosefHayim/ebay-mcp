import { Buffer } from 'node:buffer';
import { number, object, prettifyError, string } from 'zod';

import type { EbayCredentials } from '../environment.js';
import { PRODUCTION_SCOPES, SANDBOX_SCOPES } from './oauth-scopes.js';

export type TokenKind = 'application' | 'user';

export interface SavedToken {
  accessToken: string;
  expiresAtMilliseconds: number;
}

const MISSING_ACCESS_TOKEN = 'eBay did not return an access token';
const MISSING_EXPIRES_IN = 'eBay did not return expires_in';
const MISSING_REFRESH_TOKEN = 'eBay did not return a refresh token';

const tokenReplySchema = object(
  {
    access_token: string({ error: MISSING_ACCESS_TOKEN }).min(1, {
      error: MISSING_ACCESS_TOKEN,
    }),
    expires_in: number({ error: MISSING_EXPIRES_IN }).positive({
      error: MISSING_EXPIRES_IN,
    }),
  },
  { error: MISSING_ACCESS_TOKEN },
);

const refreshTokenReplySchema = object(
  {
    refresh_token: string({ error: MISSING_REFRESH_TOKEN }).min(1, {
      error: MISSING_REFRESH_TOKEN,
    }),
  },
  { error: MISSING_REFRESH_TOKEN },
);

function createTokenGrantForm(
  credentials: EbayCredentials,
  tokenKind: TokenKind,
  applicationScope: string,
): URLSearchParams {
  if (tokenKind == 'application') {
    return new URLSearchParams({
      grant_type: 'client_credentials',
      scope: applicationScope,
    });
  }

  if (credentials.refreshToken == null) {
    throw new Error('EBAY_USER_REFRESH_TOKEN is missing');
  }

  return new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: credentials.refreshToken,
  });
}

function createBasicTokenRequest(
  credentials: EbayCredentials,
  grantForm: URLSearchParams,
): RequestInit {
  const clientPair = `${credentials.clientId}:${credentials.clientSecret}`;
  const encodedClientPair = Buffer.from(clientPair).toString('base64');

  return {
    method: 'POST',
    headers: {
      Authorization: `Basic ${encodedClientPair}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: grantForm,
  };
}

/** The token request for a user token, or for an application token with the given scope. */
export function createTokenRequest(
  credentials: EbayCredentials,
  tokenKind: TokenKind,
  applicationScope: string,
): RequestInit {
  const grantForm = createTokenGrantForm(
    credentials,
    tokenKind,
    applicationScope,
  );
  return createBasicTokenRequest(credentials, grantForm);
}

interface SellerSignIn {
  credentials: EbayCredentials;
  ruName: string;
  signInState: string;
  /** The scopes to ask for, or null to ask for the default ones. */
  chosenScopes: string[] | null;
}

/** @see https://developer.ebay.com/api-docs/static/oauth-authorization-code-grant.html */
export function createSignInUrl({
  credentials,
  ruName,
  signInState,
  chosenScopes,
}: SellerSignIn): URL {
  let signInUrl = new URL('https://auth.ebay.com/oauth2/authorize');
  let scopes = PRODUCTION_SCOPES;

  if (credentials.site == 'sandbox') {
    signInUrl = new URL('https://auth.sandbox.ebay.com/oauth2/authorize');
    scopes = SANDBOX_SCOPES;
  }

  if (chosenScopes != null) {
    scopes = chosenScopes;
  }

  signInUrl.searchParams.set('client_id', credentials.clientId);
  signInUrl.searchParams.set('redirect_uri', ruName);
  signInUrl.searchParams.set('response_type', 'code');
  signInUrl.searchParams.set('scope', scopes.join(' '));
  // eBay sends state back unchanged, which proves the pasted address came from this sign-in.
  signInUrl.searchParams.set('state', signInState);
  return signInUrl;
}

/** @see https://developer.ebay.com/api-docs/static/oauth-auth-code-grant-request.html */
export function createCodeExchangeRequest(
  credentials: EbayCredentials,
  authorizationCode: string,
  ruName: string,
): RequestInit {
  const grantForm = new URLSearchParams({
    grant_type: 'authorization_code',
    code: authorizationCode,
    redirect_uri: ruName,
  });
  return createBasicTokenRequest(credentials, grantForm);
}

export function readRefreshToken(tokenReply: unknown): string {
  const checkedReply = refreshTokenReplySchema.safeParse(tokenReply);

  if (!checkedReply.success) {
    throw new Error(prettifyError(checkedReply.error));
  }

  return checkedReply.data.refresh_token;
}

/** Names a saved token: the user token, or the application token of one scope. */
export function createSavedTokenName(
  tokenKind: TokenKind,
  applicationScope: string,
): string {
  if (tokenKind == 'user') {
    return 'user';
  }

  return `application ${applicationScope}`;
}

export function createSavedToken(
  tokenReply: unknown,
  nowMilliseconds: number,
): SavedToken {
  const checkedReply = tokenReplySchema.safeParse(tokenReply);

  if (!checkedReply.success) {
    throw new Error(prettifyError(checkedReply.error));
  }

  // Renew a minute early so a call never goes out with an expired token.
  const lifetimeSeconds = Math.max(checkedReply.data.expires_in - 60, 1);

  return {
    accessToken: checkedReply.data.access_token,
    expiresAtMilliseconds: nowMilliseconds + lifetimeSeconds * 1000,
  };
}
