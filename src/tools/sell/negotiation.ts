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
        'Returns listings with interested buyers that can get a discount offer. Listings managed with the Inventory API are not supported.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        limit: int()
          .min(1)
          .max(200)
          .optional()
          .describe('Listings per page, 1 to 200. Default 10.'),
        offset: int()
          .min(0)
          .optional()
          .describe('The number of results to skip. Default 0.'),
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
        'Sends a real discount offer on one listing to its interested buyers. The offer lasts 2 days. Find listings with ebay_find_eligible_items.',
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
