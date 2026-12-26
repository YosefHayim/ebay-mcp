import type { McpServer } from '@modelcontextprotocol/server';
import { int, object, string } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { BUSINESS_ERROR } from '../../ebay/graphql-reply.js';
import { createToolReply } from '../tool-reply.js';

const OFFER =
  'offer { offerId status offerPrice { original { value currency } } quantity expiresAt message }';

const OFFER_ERRORS = `
    ${BUSINESS_ERROR}
    ... on OfferBusinessRulesViolated { violations { ruleDescription } }
    ... on ReferenceArgumentsNotFound { argumentNames }`;

const ACCEPT_OFFER_MUTATION = `
mutation AcceptOffer($input: AcceptOfferInput!) {
  acceptOffer(input: $input) {
    __typename
    ... on AcceptOfferSent {
      ${OFFER}
      purchaseReference { ... on ItemCommitment { itemCommitmentId } }
    }
    ${OFFER_ERRORS}
  }
}`;

const COUNTER_OFFER_MUTATION = `
mutation CounterOffer($input: CounterOfferInput!) {
  counterOffer(input: $input) {
    __typename
    ... on CounterOfferSent { ${OFFER} }
    ${OFFER_ERRORS}
  }
}`;

const DECLINE_OFFER_MUTATION = `
mutation DeclineOffer($input: DeclineOfferInput!) {
  declineOffer(input: $input) {
    __typename
    ... on DeclineOfferSent { ${OFFER} }
    ${OFFER_ERRORS}
  }
}`;

const offerFields = {
  itemId: string()
    .min(1)
    .describe('The ID of the item the offer is for, from the offer itself.'),
  offerId: string()
    .min(1)
    .describe(
      'The ID of a pending offer, from sellerNegotiationHistory in ebay_run_graphql_query.',
    ),
  message: string()
    .optional()
    .describe('A note the buyer sees with the answer.'),
};

export function registerSellOfferTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/develop/api/sell/sell_offer#sell-sell_offer-mutation-acceptoffer */
  server.registerTool(
    'ebay_accept_offer',
    {
      description:
        "Accepts a buyer's pending offer. This sells the item at the offered price, so ask the seller first. Needs the sell.offer scope.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object(offerFields),
    },
    async function acceptOffer({ itemId, offerId, message }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'acceptOffer',
        query: ACCEPT_OFFER_MUTATION,
        input: { itemId, offerId, message },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/sell_offer#sell-sell_offer-mutation-counteroffer */
  server.registerTool(
    'ebay_counter_offer',
    {
      description:
        "Answers a buyer's pending offer with another price or quantity. The buyer can accept it, so the price must be one the seller agreed to. Needs the sell.offer scope.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        ...offerFields,
        price: string()
          .min(1)
          .describe('The new price for one item, such as 45.00.'),
        currency: string()
          .length(3)
          .describe('The currency of the listing, such as USD.'),
        quantity: int()
          .min(1)
          .optional()
          .describe('How many items the counteroffer is for.'),
      }),
    },
    async function counterOffer({
      itemId,
      offerId,
      message,
      price,
      currency,
      quantity,
    }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'counterOffer',
        query: COUNTER_OFFER_MUTATION,
        input: {
          itemId,
          offerId,
          message,
          proposedPrice: { value: price, currency },
          quantity,
        },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/sell_offer#sell-sell_offer-mutation-declineoffer */
  server.registerTool(
    'ebay_decline_offer',
    {
      description:
        "Declines a buyer's pending offer and ends that negotiation. Needs the sell.offer scope.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object(offerFields),
    },
    async function declineOffer({ itemId, offerId, message }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'declineOffer',
        query: DECLINE_OFFER_MUTATION,
        input: { itemId, offerId, message },
      });

      return createToolReply(ebayReply);
    },
  );
}
