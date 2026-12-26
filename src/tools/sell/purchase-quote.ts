import type { McpServer } from '@modelcontextprotocol/server';
import { array, boolean, looseObject, object, string } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';

/** eBay's limit for bulkUpdatePurchaseQuotes. */
const MAX_QUOTES_PER_UPDATE = 100;

const BUSINESS_ERROR = '... on BusinessError { errorCode errorMessage }';

const CREATE_PURCHASE_QUOTE_MUTATION = `
mutation CreatePurchaseQuote($input: CreatePurchaseQuoteInput!) {
  createPurchaseQuote(input: $input) {
    __typename
    ... on CreatePurchaseQuoteSuccess { purchaseQuote { purchaseQuoteId } }
    ${BUSINESS_ERROR}
    ... on CreatePurchaseQuoteBusinessError { retryable }
  }
}`;

const UPDATED_QUOTES = 'updatedPurchaseQuotes { purchaseQuoteId }';

const REFUSED_QUOTES =
  'failures { inputPurchaseQuoteId errorCode displayMessage retryable }';

const BULK_UPDATE_PURCHASE_QUOTES_MUTATION = `
mutation BulkUpdatePurchaseQuotes($input: BulkUpdatePurchaseQuotesInput!) {
  bulkUpdatePurchaseQuotes(input: $input) {
    __typename
    ${BUSINESS_ERROR}
    ... on BulkUpdatePurchaseQuotesSuccess { ${UPDATED_QUOTES} }
    ... on BulkUpdatePurchaseQuotesPartialFailure { ${UPDATED_QUOTES} ${REFUSED_QUOTES} }
    ... on BulkUpdatePurchaseQuotesCompleteFailure { ${REFUSED_QUOTES} }
  }
}`;

const unpaidSalesField = array(
  object({
    itemCommitmentId: string()
      .min(1)
      .describe(
        'One unpaid sale, from itemCommitments in ebay_run_graphql_query.',
      ),
  }),
)
  .min(2)
  .describe(
    'Every unpaid sale in the invoice: two or more, all from the same buyer.',
  );

const logisticsOptionsField = looseObject({}).describe(
  'Shipping or pickup choices for the buyer: eBay refuses both together. Example: {"shipping": [{"shippingServiceCode": "USPSParcel", "cost": {"value": "12.99", "currency": "USD"}}]} or {"pickup": [{"displayName": "Shop", "cost": {"value": "0.00", "currency": "USD"}}]}.',
);

const quoteFields = {
  messageToBuyer: string()
    .max(512)
    .optional()
    .describe('A note to the buyer, up to 512 characters.'),
  total: looseObject({})
    .optional()
    .describe(
      'An extra charge or a shipping discount. Example: {"additionalCharge": {"value": "2.50", "currency": "USD"}, "shippingDiscount": {"value": "1.00", "currency": "USD"}}.',
    ),
  emailCopyToSeller: boolean()
    .optional()
    .describe('True to email the seller a copy.'),
};

export function registerSellPurchaseQuoteTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://github.com/eBay/public-api-migration-skills/blob/main/skills/order-management/references/operations/createPurchaseQuote_doc.md */
  server.registerTool(
    'ebay_create_purchase_quote',
    {
      description:
        'Sends a buyer one combined invoice, called a purchase quote, for two or more unpaid sales. Needs the sell.purchase.quote scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        ...quoteFields,
        lineItems: unpaidSalesField,
        logisticsOptions: logisticsOptionsField,
      }),
    },
    async function createPurchaseQuote(purchaseQuote) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'createPurchaseQuote',
        query: CREATE_PURCHASE_QUOTE_MUTATION,
        input: purchaseQuote,
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://github.com/eBay/public-api-migration-skills/blob/main/skills/order-management/references/operations/bulkUpdatePurchaseQuote_doc.md */
  server.registerTool(
    'ebay_bulk_update_purchase_quotes',
    {
      description:
        'Changes up to 100 combined invoices before the buyers pay. Lists replace the old ones in full, so a sale left out of lineItems leaves the invoice. eBay may refuse some of them: check failures. Needs the sell.purchase.quote scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        updates: array(
          object({
            ...quoteFields,
            purchaseQuoteId: string()
              .min(1)
              .describe('The ID that ebay_create_purchase_quote returned.'),
            lineItems: unpaidSalesField.optional(),
            logisticsOptions: logisticsOptionsField.optional(),
          }),
        )
          .min(1)
          .max(MAX_QUOTES_PER_UPDATE)
          .describe('One entry per invoice, with only what changes.'),
      }),
    },
    async function bulkUpdatePurchaseQuotes({ updates }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'bulkUpdatePurchaseQuotes',
        query: BULK_UPDATE_PURCHASE_QUOTES_MUTATION,
        input: { updates },
      });

      return createToolReply(ebayReply);
    },
  );
}
