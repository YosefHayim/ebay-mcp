import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string, int } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';

const RECOMMENDATION_API_PATH = '/sell/recommendation/v1';

export function registerSellRecommendationTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/recommendation/resources/listing_recommendation/methods/findListingRecommendations */
  server.registerTool(
    'ebay_find_listing_recommendations',
    {
      description:
        'The find method currently returns information for a single recommendation type (AD) which contains information that sellers can use to configure Promoted Listings ad campaigns.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: string()
          .optional()
          .describe(
            'Provide a list of key-value pairs to specify the criteria you want to use to filter the response.',
          ),
        limit: int()
          .min(1)
          .max(500)
          .optional()
          .describe(
            'Use this query parameter to set the maximum number of ads to return on a page from the paginated response.',
          ),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'Specifies the number of ads to skip in the result set before returning the first ad in the paginated response.',
          ),
        findListingRecommendationRequest: looseObject({})
          .optional()
          .describe(
            'eBay FindListingRecommendationRequest, such as {"listingIds": ["<listing ID>"]}.',
          ),
      }),
    },
    async function findListingRecommendations({
      filter,
      limit,
      offset,
      findListingRecommendationRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${RECOMMENDATION_API_PATH}/find`,
        tokenKind: 'user',
        query: { filter, limit, offset },
        document: findListingRecommendationRequest,
      });
      return createToolReply(ebayReply);
    },
  );
}
