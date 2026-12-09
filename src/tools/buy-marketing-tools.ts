import type { McpServer } from '@modelcontextprotocol/server';
import { object, string } from 'zod';

import type { EbayClient } from '../ebay/ebay-client.js';
import { BUY_MARKETING_SCOPE } from '../ebay/oauth-scopes.js';

const MARKETING_API_PATH = '/buy/marketing/v1_beta';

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
        limit: string()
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}
