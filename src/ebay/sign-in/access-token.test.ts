import { describe, expect, test } from 'vitest';

import type { EbayCredentials } from '../../environment.js';
import {
  createSavedToken,
  createSignInUrl,
  readRefreshToken,
} from './access-token.js';
import { PRODUCTION_SCOPES } from './oauth-scopes.js';

const credentials: EbayCredentials = {
  clientId: 'client-id',
  clientSecret: 'client-secret',
  site: 'production',
  refreshToken: null,
  marketplaceId: 'EBAY_US',
  contentLanguage: 'en-US',
  buyerLocation: null,
};

describe('an incomplete token reply', function describeIncompleteTokenReply() {
  test('says that eBay did not return an access token', function reportsMissingAccessToken() {
    function saveEmptyReply() {
      createSavedToken({}, 0);
    }

    expect(saveEmptyReply).toThrow(
      new Error(
        '✖ eBay did not return an access token\n  → at access_token\n✖ eBay did not return expires_in\n  → at expires_in',
      ),
    );
  });

  test('says that eBay did not return a refresh token', function reportsMissingRefreshToken() {
    function readEmptyReply() {
      readRefreshToken({});
    }

    expect(readEmptyReply).toThrow(
      new Error('✖ eBay did not return a refresh token\n  → at refresh_token'),
    );
  });
});

describe('createSignInUrl', function describeSignInUrl() {
  test('asks for the default scopes when none are chosen', function asksForDefaultScopes() {
    const signInUrl = createSignInUrl({
      credentials,
      ruName: 'ru-name',
      signInState: 'state',
      chosenScopes: null,
    });

    expect(signInUrl.searchParams.get('scope')).toBe(
      PRODUCTION_SCOPES.join(' '),
    );
  });

  test('asks for exactly the chosen scopes', function asksForChosenScopes() {
    const chosenScopes = [
      'https://api.ebay.com/oauth/api_scope',
      'https://api.ebay.com/oauth/api_scope/buy.offer.auction',
    ];

    const signInUrl = createSignInUrl({
      credentials,
      ruName: 'ru-name',
      signInState: 'state',
      chosenScopes,
    });

    expect(signInUrl.searchParams.get('scope')).toBe(chosenScopes.join(' '));
  });
});
