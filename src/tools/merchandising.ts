import type { McpServer } from '@modelcontextprotocol/server';
import { array, int, looseObject, object, string } from 'zod';

import type { EbayClient } from '../ebay/client.js';
import { createToolReply } from './tool-reply.js';

const MAX_RESULTS_DESCRIPTION =
  'The most items to return, up to 50. eBay returns 20 when left out.';

const ITEM_FILTER_DESCRIPTION =
  'eBay ItemFilter entries with name and value, and sometimes paramName and paramValue. eBay supports only the WorldOfGoodOnly filter, for example [{"name":"WorldOfGoodOnly","value":["true"]}].';

const AFFILIATE_DESCRIPTION =
  'eBay Affiliate, for affiliate tracking in the item links: trackingId, networkId and customId, for example {"networkId":"9","trackingId":"123"}.';

export function registerMerchandisingTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/devzone/merchandising/docs/CallRef/getSimilarItems.html */
  server.registerTool(
    'ebay_merchandising_get_similar_items',
    {
      description:
        'Gets listings similar to one listing. Works in production only, not in the sandbox. Uses the Merchandising call getSimilarItems.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        itemId: string()
          .min(1)
          .max(19)
          .describe('The listing to find similar items for.'),
        maxResults: int()
          .min(1)
          .max(50)
          .optional()
          .describe(MAX_RESULTS_DESCRIPTION),
        categoryId: array(string())
          .optional()
          .describe('Only return items from these category ids.'),
        categoryIdExclude: array(string().max(19))
          .optional()
          .describe('Leave out items from these category ids.'),
        listingType: string()
          .max(19)
          .optional()
          .describe(
            'Only return this kind of listing, such as FixedPriceItem or Chinese.',
          ),
        endTimeFrom: string()
          .optional()
          .describe(
            'Only items ending at or after this ISO 8601 date and time.',
          ),
        endTimeTo: string()
          .optional()
          .describe(
            'Only items ending at or before this ISO 8601 date and time.',
          ),
        itemFilter: array(looseObject({}))
          .optional()
          .describe(ITEM_FILTER_DESCRIPTION),
        affiliate: looseObject({}).optional().describe(AFFILIATE_DESCRIPTION),
      }),
    },
    async function getSimilarItems(requestFields) {
      const ebayReply = await client.sendMerchandisingCall(
        'getSimilarItems',
        requestFields,
      );
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/merchandising/docs/CallRef/getMostWatchedItems.html */
  server.registerTool(
    'ebay_merchandising_get_most_watched_items',
    {
      description:
        'Gets the listings that most buyers are watching, optionally in one category. Works in production only, not in the sandbox. Uses the Merchandising call getMostWatchedItems.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        categoryId: string()
          .max(10)
          .optional()
          .describe('Only return items from this category id.'),
        maxResults: int()
          .min(1)
          .max(50)
          .optional()
          .describe(MAX_RESULTS_DESCRIPTION),
        affiliate: looseObject({}).optional().describe(AFFILIATE_DESCRIPTION),
      }),
    },
    async function getMostWatchedItems(requestFields) {
      const ebayReply = await client.sendMerchandisingCall(
        'getMostWatchedItems',
        requestFields,
      );
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/merchandising/docs/CallRef/getRelatedCategoryItems.html */
  server.registerTool(
    'ebay_merchandising_get_related_category_items',
    {
      description:
        'Gets listings from categories related to a category or a listing. Works in production only, not in the sandbox. Uses the Merchandising call getRelatedCategoryItems.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        categoryId: string()
          .max(10)
          .optional()
          .describe('The category to find related items for.'),
        itemId: string()
          .max(19)
          .optional()
          .describe('The listing whose category to find related items for.'),
        itemFilter: array(looseObject({}))
          .optional()
          .describe(ITEM_FILTER_DESCRIPTION),
        maxResults: int()
          .min(1)
          .max(50)
          .optional()
          .describe(MAX_RESULTS_DESCRIPTION),
        affiliate: looseObject({}).optional().describe(AFFILIATE_DESCRIPTION),
      }),
    },
    async function getRelatedCategoryItems(requestFields) {
      const ebayReply = await client.sendMerchandisingCall(
        'getRelatedCategoryItems',
        requestFields,
      );
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/merchandising/docs/CallRef/getVersion.html */
  server.registerTool(
    'ebay_merchandising_get_version',
    {
      description:
        'Gets the current version of the Merchandising API. Works in production only, not in the sandbox. Uses the Merchandising call getVersion.',
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function getVersion() {
      const ebayReply = await client.sendMerchandisingCall('getVersion', {});
      return createToolReply(ebayReply);
    },
  );
}
