import { describe, expect, test } from 'vitest';

import { createEbayUrl } from './url.js';

describe('createEbayUrl', function describeEbayUrl() {
  test('uses the sandbox domain for the sandbox site', function usesSandboxDomain() {
    const ebayUrl = createEbayUrl({
      site: 'sandbox',
      host: 'api',
      endpointPath: '/sell/inventory/v1/location',
    });

    expect(ebayUrl.href).toBe(
      'https://api.sandbox.ebay.com/sell/inventory/v1/location',
    );
  });

  test('uses the production domain and keeps only the given query fields', function usesProductionDomainAndGivenQuery() {
    const ebayUrl = createEbayUrl({
      site: 'production',
      host: 'apiz',
      endpointPath: '/sell/finances/v1/payout',
      query: {
        limit: 10,
        offset: undefined,
        isActive: false,
      },
    });

    expect(ebayUrl.href).toBe(
      'https://apiz.ebay.com/sell/finances/v1/payout?limit=10&isActive=false',
    );
  });

  test('refuses a path with a .. part from an id', function refusesDotDotPathPart() {
    function createDotDotItemUrl(): void {
      createEbayUrl({
        site: 'sandbox',
        host: 'api',
        endpointPath: '/buy/browse/v1/item/..',
      });
    }

    expect(createDotDotItemUrl).toThrow(
      'The eBay call path /buy/browse/v1/item/.. has a . or .. part, so it is refused.',
    );
  });
});
