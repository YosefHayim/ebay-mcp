import { describe, expect, test } from 'vitest';

import { createEbayUrl } from './ebay-url.js';

describe('createEbayUrl', () => {
  test('uses the sandbox domain for the sandbox site', () => {
    const ebayUrl = createEbayUrl(
      'sandbox',
      'api',
      '/sell/inventory/v1/location',
    );

    expect(ebayUrl.href).toBe(
      'https://api.sandbox.ebay.com/sell/inventory/v1/location',
    );
  });

  test('uses the production domain and keeps only the given query fields', () => {
    const ebayUrl = createEbayUrl(
      'production',
      'apiz',
      '/sell/finances/v1/payout',
      {
        limit: 10,
        offset: undefined,
        isActive: false,
      },
    );

    expect(ebayUrl.href).toBe(
      'https://apiz.ebay.com/sell/finances/v1/payout?limit=10&isActive=false',
    );
  });

  test('refuses a path with a .. part from an id', () => {
    function createDotDotItemUrl(): void {
      createEbayUrl('sandbox', 'api', '/buy/browse/v1/item/..');
    }

    expect(createDotDotItemUrl).toThrow(
      'The eBay call path /buy/browse/v1/item/.. has a . or .. part, so it is refused.',
    );
  });
});
