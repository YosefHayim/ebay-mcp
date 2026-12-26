import { describe, expect, test } from 'vitest';

import type { EbayCredentials } from '../environment.js';
import { createSignInUrl } from './access-token.js';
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

describe('createSignInUrl', () => {
  test('asks for the default scopes when none are chosen', () => {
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

  test('asks for exactly the chosen scopes', () => {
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
