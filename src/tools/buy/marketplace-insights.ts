import type { McpServer } from '@modelcontextprotocol/server';
import { object, string, int } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';
import { BUY_MARKETPLACE_INSIGHTS_SCOPE } from '../../ebay/sign-in/oauth-scopes.js';

const MARKETPLACE_INSIGHTS_API_PATH = '/buy/marketplace_insights/v1_beta';

export function registerBuyMarketplaceInsightsTools(
  server: McpServer,
  client: EbayClient,
): void {
  // eBay does not publish this Limited Release spec openly; the path and fields match the
  // generated types of its OpenAPI file in the hendt/ebay-api library.
  /** @see https://developer.ebay.com/api-docs/buy/marketplace-insights/resources/item_sales/methods/search */
  server.registerTool(
    'ebay_marketplace_insights_search',
    {
      description:
        'Searches items sold in the last 90 days by keyword, category, ePID or GTIN. For items for sale now, use ebay_search.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        aspectFilter: string().optional().describe('Item aspects to match.'),
        categoryIds: string()
          .optional()
          .describe(
            'The category ID is used to limit the results. One category ID or a comma separated list of IDs.',
          ),
        epid: string()
          .optional()
          .describe(
            'The ePID is the eBay product identifier of a product from the eBay product catalog.',
          ),
        fieldgroups: string()
          .optional()
          .describe(
            'A comma separated list of values that controls what is returned in the response.',
          ),
        filter: string()
          .optional()
          .describe(
            'Filters that narrow the results, comma separated, such as price:[10..50],priceCurrency:USD.',
          ),
        gtin: string()
          .optional()
          .describe("The item's Global Trade Item Number: a UPC, EAN or ISBN."),
        limit: int()
          .min(1)
          .optional()
          .describe(
            'The number of items, from the result set, returned in a single page.',
          ),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'The number of items to skip in the result set. It must be zero or a multiple of limit.',
          ),
        q: string()
          .optional()
          .describe(
            'A string consisting of one or more keywords used to search for sold items on eBay.',
          ),
        sort: string().optional().describe('The order of the returned items.'),
      }),
    },
    async function searchItemSales({
      aspectFilter,
      categoryIds,
      epid,
      fieldgroups,
      filter,
      gtin,
      limit,
      offset,
      q,
      sort,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETPLACE_INSIGHTS_API_PATH}/item_sales/search`,
        tokenKind: 'application',
        applicationScope: BUY_MARKETPLACE_INSIGHTS_SCOPE,
        query: {
          aspect_filter: aspectFilter,
          category_ids: categoryIds,
          epid,
          fieldgroups,
          filter,
          gtin,
          limit,
          offset,
          q,
          sort,
        },
      });
      return createToolReply(ebayReply);
    },
  );
}
