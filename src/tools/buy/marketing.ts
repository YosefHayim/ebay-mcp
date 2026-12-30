import type { McpServer } from '@modelcontextprotocol/server';
import { object, string, int } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';
import {
  BUY_MARKETING_SCOPE,
  BUY_SIMILAR_ITEMS_SCOPE,
} from '../../ebay/oauth-scopes.js';

const MARKETING_API_PATH = '/buy/marketing/v1';

export function registerBuyMarketingTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/buy/marketing/resources/merchandised_product/methods/getMerchandisedProducts */
  server.registerTool(
    'ebay_get_merchandised_products',
    {
      description:
        'This method returns an array of products based on the category and metric specified.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        aspectFilter: string()
          .optional()
          .describe(
            'This value specifies the aspect name/value pairs used to further refine product results.',
          ),
        categoryId: string()
          .min(1)
          .describe(
            'This query parameter limits the products returned to a specific eBay category.',
          ),
        limit: int()
          .min(1)
          .optional()
          .describe(
            'This value specifies the maximum number of products to return in a result set.',
          ),
        metricName: string()
          .min(1)
          .describe(
            'This value filters the result set by the specified metric.',
          ),
      }),
    },
    async function getMerchandisedProducts({
      aspectFilter,
      categoryId,
      limit,
      metricName,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/merchandised_product`,
        tokenKind: 'application',
        applicationScope: BUY_MARKETING_SCOPE,
        query: {
          aspect_filter: aspectFilter,
          category_id: categoryId,
          limit,
          metric_name: metricName,
        },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/marketing/v1/resources/most_watched_items/methods/getMostWatchedItems */
  server.registerTool(
    'ebay_get_most_watched_items',
    {
      description:
        'Lists the items with the most watchers in one leaf category, with price and watch count. Limited Release: eBay must approve the app.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        categoryId: string()
          .min(1)
          .describe('The leaf category to get the most watched items of.'),
        maxResults: int()
          .min(1)
          .max(50)
          .optional()
          .describe('How many items to return, from 1 to 50. eBay uses 20.'),
      }),
    },
    async function getMostWatchedItems({ categoryId, maxResults }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/most_watched_items`,
        tokenKind: 'application',
        applicationScope: BUY_MARKETING_SCOPE,
        query: { category_id: categoryId, max_results: maxResults },
        takesBuyerLocation: true,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/marketing/v1/resources/similar_items/methods/getSimilarItems */
  server.registerTool(
    'ebay_get_similar_items',
    {
      description:
        'Lists items that could replace the given item, matched by product or by title and item specifics. Limited Release: eBay must approve the app.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        itemId: string()
          .min(1)
          .describe(
            'The numeric item ID, such as 110123456789, not the v1|…|0 form.',
          ),
        buyingOption: string()
          .optional()
          .describe(
            'Return only this kind of listing: FIXED_PRICE, AUCTION, BEST_OFFER or CLASSIFIED_AD.',
          ),
        excludedCategoryIds: string()
          .optional()
          .describe('Categories to leave out of the list, by ID.'),
        filter: string()
          .optional()
          .describe(
            'A filter on the end date, the only one eBay supports: itemEndDate.',
          ),
        maxResults: int()
          .min(1)
          .max(50)
          .optional()
          .describe('How many items to return, up to 50. eBay uses 20.'),
      }),
    },
    async function getSimilarItems({
      itemId,
      buyingOption,
      excludedCategoryIds,
      filter,
      maxResults,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/similar_items`,
        tokenKind: 'application',
        applicationScope: BUY_SIMILAR_ITEMS_SCOPE,
        query: {
          item_id: itemId,
          buying_option: buyingOption,
          excluded_category_ids: excludedCategoryIds,
          filter,
          max_results: maxResults,
        },
        takesBuyerLocation: true,
      });
      return createToolReply(ebayReply);
    },
  );
}
