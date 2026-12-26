import type { McpServer } from '@modelcontextprotocol/server';
import { array, looseObject, object, string } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';

const BUSINESS_ERROR = '... on BusinessError { errorCode errorMessage }';

const REQUEST_PURCHASE_QUOTE_MUTATION = `
mutation RequestPurchaseQuote($input: RequestPurchaseQuoteInput!) {
  requestPurchaseQuote(input: $input) {
    __typename
    ... on RequestPurchaseQuoteSuccess { purchaseQuote { purchaseQuoteId } }
    ${BUSINESS_ERROR}
    ... on RequestPurchaseQuoteBusinessError { retryable }
  }
}`;

export function registerBuyPurchaseQuoteTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/develop/api/buy/buy_purchase_quote#buy-buy_purchase_quote-mutation-requestpurchasequote */
  server.registerTool(
    'ebay_request_purchase_quote',
    {
      description:
        'Asks a seller for one combined invoice, called a purchase quote, for two or more unpaid purchases. It sends the seller a request, so ask the user first. Needs the buy.purchase.quote scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        lineItems: array(
          object({
            itemCommitmentId: string()
              .min(1)
              .describe(
                'One unpaid purchase, from itemCommitments in ebay_run_graphql_query.',
              ),
          }),
        )
          .min(2)
          .describe('The unpaid purchases to combine, two or more.'),
        messageToSeller: string()
          .max(512)
          .optional()
          .describe('A note to the seller, up to 512 characters.'),
        shippingAddress: looseObject({})
          .optional()
          .describe(
            'Another address to ship to than the one eBay has on file. Fields: addressLine1, addressLine2, city, stateOrProvince, postalCode, country, email, phone. Example: {"addressLine1": "1 Main St", "city": "Austin", "stateOrProvince": "TX", "postalCode": "78701", "country": "US"}.',
          ),
      }),
    },
    async function requestPurchaseQuote(quoteRequest) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'requestPurchaseQuote',
        query: REQUEST_PURCHASE_QUOTE_MUTATION,
        input: quoteRequest,
      });

      return createToolReply(ebayReply);
    },
  );
}
