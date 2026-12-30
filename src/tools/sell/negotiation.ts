import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, int } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';

const NEGOTIATION_API_PATH = '/sell/negotiation/v1';

export function registerSellNegotiationTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/negotiation/resources/offer/methods/findEligibleItems */
  server.registerTool(
    'ebay_find_eligible_items',
    {
      description:
        "This method evaluates a seller's current listings and returns the set of IDs that are eligible for a seller-initiated discount offer to a buyer.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        limit: int()
          .min(1)
          .max(200)
          .optional()
          .describe(
            'This query parameter specifies the maximum number of items to return from the result set on a page in the paginated response.',
          ),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'This query parameter specifies the number of results to skip in the result set before returning the first result in the paginated response.',
          ),
      }),
    },
    async function findEligibleItems({ limit, offset }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${NEGOTIATION_API_PATH}/find_eligible_items`,
        tokenKind: 'user',
        query: { limit, offset },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/negotiation/resources/offer/methods/sendOfferToInterestedBuyers */
  server.registerTool(
    'ebay_send_offer_to_interested_buyers',
    {
      description:
        'This method sends eligible buyers offers to purchase items in a listing at a discount.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        createOffersRequest: looseObject({}).describe(
          'eBay CreateOffersRequest. Required: offeredItems with exactly one item: listingId plus price or discountPercentage (5 or more). Such as {"offeredItems": [{"listingId": "<listing ID>", "discountPercentage": "10", "quantity": 1}], "allowCounterOffer": false}.',
        ),
      }),
    },
    async function sendOfferToInterestedBuyers({ createOffersRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${NEGOTIATION_API_PATH}/send_offer_to_interested_buyers`,
        tokenKind: 'user',
        document: createOffersRequest,
      });
      return createToolReply(ebayReply);
    },
  );
}
