import type { RestCallExample } from './older-api-calls.js';

const MERCHANDISING_CALL =
  'POST https://svcs.sandbox.ebay.com/MerchandisingService';

export const MERCHANDISING_CALLS: RestCallExample[] = [
  {
    toolName: 'ebay_merchandising_get_similar_items',
    toolArguments: {
      itemId: '110000000001',
      maxResults: 5,
      categoryId: ['9355'],
      categoryIdExclude: ['15032'],
      listingType: 'FixedPriceItem',
      endTimeFrom: '2026-01-01T00:00:00.000Z',
      endTimeTo: '2026-01-31T00:00:00.000Z',
      itemFilter: [{ name: 'WorldOfGoodOnly', value: ['true'] }],
      affiliate: { networkId: '9', trackingId: '123' },
    },
    sentCall: MERCHANDISING_CALL,
    sentDocument: {
      getSimilarItemsRequest: {
        affiliate: { networkId: '9', trackingId: '123' },
        itemId: '110000000001',
        maxResults: 5,
        categoryId: ['9355'],
        categoryIdExclude: ['15032'],
        listingType: 'FixedPriceItem',
        endTimeFrom: '2026-01-01T00:00:00.000Z',
        endTimeTo: '2026-01-31T00:00:00.000Z',
        itemFilter: [{ name: 'WorldOfGoodOnly', value: ['true'] }],
      },
    },
  },
  {
    toolName: 'ebay_merchandising_get_most_watched_items',
    toolArguments: {
      categoryId: '9355',
      maxResults: 5,
      affiliate: { customId: 'shop' },
    },
    sentCall: MERCHANDISING_CALL,
    sentDocument: {
      getMostWatchedItemsRequest: {
        categoryId: '9355',
        maxResults: 5,
        affiliate: { customId: 'shop' },
      },
    },
  },
  {
    toolName: 'ebay_merchandising_get_related_category_items',
    toolArguments: {
      categoryId: '9355',
      itemId: '110000000001',
      itemFilter: [{ name: 'WorldOfGoodOnly', value: ['true'] }],
      maxResults: 5,
      affiliate: { customId: 'shop' },
    },
    sentCall: MERCHANDISING_CALL,
    sentDocument: {
      getRelatedCategoryItemsRequest: {
        affiliate: { customId: 'shop' },
        categoryId: '9355',
        itemId: '110000000001',
        itemFilter: [{ name: 'WorldOfGoodOnly', value: ['true'] }],
        maxResults: 5,
      },
    },
  },
  {
    toolName: 'ebay_merchandising_get_version',
    toolArguments: {},
    sentCall: MERCHANDISING_CALL,
    sentDocument: { getVersionRequest: {} },
  },
];
