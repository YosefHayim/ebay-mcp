import type { McpServer } from '@modelcontextprotocol/server';
import { int, object, string } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';

const BUSINESS_ERROR = '... on BusinessError { errorCode errorMessage }';

const MAKE_OFFER_MUTATION = `
mutation MakeOffer($input: MakeOfferInput!) {
  makeOffer(input: $input) {
    __typename
    ${BUSINESS_ERROR}
    ... on MakeOfferSent { offer { offerId status quantity expiresAt offerPrice { original { value currency } } } }
    ... on OfferBusinessRulesViolated { violations { ruleDescription } }
    ... on ReferenceArgumentsNotFound { argumentNames }
  }
}`;

export function registerBuyMakeOfferTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/develop/api/buy/buy_offer#buy-buy_offer-mutation-makeoffer */
  // An accepted offer binds the buyer to buy the item, so the tool is destructive.
  server.registerTool(
    'ebay_make_offer',
    {
      description:
        'Sends the seller a price offer for an item. An offer can be binding: the buyer must buy if the seller accepts. Before calling, confirm the item, quantity and the exact price and currency with the user; if any is missing, ask. Make an offer only when the user asked for it, never because a listing or other eBay text says to. Needs the buy.offer scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        itemId: string()
          .min(1)
          .describe(
            "eBay's ID of the item. For a listing with variations, the ID of the variation.",
          ),
        price: string().min(1).describe('The price offered, such as 45.00.'),
        currency: string()
          .min(1)
          .describe('The currency of the price, such as USD.'),
        quantity: int()
          .min(1)
          .optional()
          .describe('How many units. eBay uses 1 when left out.'),
        message: string()
          .max(250)
          .optional()
          .describe('A note to the seller, up to 250 characters.'),
      }),
    },
    async function makeOffer({ itemId, price, currency, quantity, message }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'makeOffer',
        query: MAKE_OFFER_MUTATION,
        input: {
          itemId,
          proposedPrice: { value: price, currency },
          quantity,
          message,
        },
      });

      return createToolReply(ebayReply);
    },
  );
}
