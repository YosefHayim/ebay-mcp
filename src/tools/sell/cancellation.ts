import type { McpServer } from '@modelcontextprotocol/server';
import { array, boolean, enum as choice, object, string } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';

const CANCELLATION = '{ cancellationId status { code displayText } }';

const BUSINESS_ERROR = '... on BusinessError { errorCode errorMessage }';

const ACTION_NOT_PERMITTED =
  '... on ContractCancellationActionNotPermittedError { availableActions { code displayText } }';

const WHY_NOT_ALLOWED = 'ineligibilityReasons { code displayMessage }';

const APPROVE_CANCELLATION_MUTATION = `
mutation ApproveContractCancellation($input: ApproveContractCancellationInput!) {
  approveContractCancellation(input: $input) {
    __typename
    ... on ApproveContractCancellationSuccess { contractCancellation ${CANCELLATION} }
    ${BUSINESS_ERROR}
    ${ACTION_NOT_PERMITTED}
  }
}`;

const DECLINE_CANCELLATION_MUTATION = `
mutation DeclineContractCancellation($input: DeclineContractCancellationInput!) {
  declineContractCancellation(input: $input) {
    __typename
    ... on DeclineContractCancellationSuccess { contractCancellation ${CANCELLATION} }
    ${BUSINESS_ERROR}
    ${ACTION_NOT_PERMITTED}
    ... on DeclineCancellationInputValidationError { violations { code displayMessage } }
  }
}`;

const CANCEL_ORDER_MUTATION = `
mutation CreateOrderCancellation($input: CreateOrderCancellationInput!) {
  createOrderCancellation(input: $input) {
    __typename
    ... on CreateOrderCancellationSuccess { orderCancellation ${CANCELLATION} }
    ${BUSINESS_ERROR}
    ... on OrderCancellationEligibilityError { ${WHY_NOT_ALLOWED} }
    ... on OrderLineItemCancellationEligibilityError { ${WHY_NOT_ALLOWED} }
  }
}`;

const CANCEL_ITEM_COMMITMENT_MUTATION = `
mutation CreateItemCommitmentCancellation($input: CreateItemCommitmentCancellationInput!) {
  createItemCommitmentCancellation(input: $input) {
    __typename
    ... on CreateItemCommitmentCancellationSuccess { itemCommitmentCancellation ${CANCELLATION} }
    ${BUSINESS_ERROR}
    ... on ItemCommitmentCancellationEligibilityError { ${WHY_NOT_ALLOWED} }
  }
}`;

const CANCEL_PURCHASE_QUOTE_MUTATION = `
mutation CreatePurchaseQuoteCancellation($input: CreatePurchaseQuoteCancellationInput!) {
  createPurchaseQuoteCancellation(input: $input) {
    __typename
    ... on CreatePurchaseQuoteCancellationSuccess { purchaseQuoteCancellation ${CANCELLATION} }
    ${BUSINESS_ERROR}
    ... on PurchaseQuoteCancellationEligibilityError { ${WHY_NOT_ALLOWED} }
  }
}`;

const cancellationIdField = string()
  .min(1)
  .describe(
    'The cancellation ID, from sellerContractCancellations in ebay_run_graphql_query.',
  );

const cancellationReasonField = choice([
  'BUYER_REQUESTED',
  'OUT_OF_STOCK',
  'SHIPPING_ADDRESS_ISSUES',
  'UNPAID_CONTRACT',
]).describe('Why the seller cancels.');

const relistField = boolean().describe(
  'True to list the items again. Must be false when the reason is OUT_OF_STOCK.',
);

export function registerSellCancellationTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/develop/api/sell/cancellation#sell-cancellation-mutation-approvecontractcancellation */
  server.registerTool(
    'ebay_approve_contract_cancellation',
    {
      description:
        "Approves a buyer's request to cancel. A paid order is then refunded, so ask the seller first. Needs the sell.cancellation scope.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        cancellationId: cancellationIdField,
        relistAllItems: relistField,
      }),
    },
    async function approveContractCancellation({
      cancellationId,
      relistAllItems,
    }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'approveContractCancellation',
        query: APPROVE_CANCELLATION_MUTATION,
        input: { cancellationId, relistAllItems },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/cancellation#sell-cancellation-mutation-declinecontractcancellation */
  server.registerTool(
    'ebay_decline_contract_cancellation',
    {
      description:
        "Declines a buyer's request to cancel, usually because the item is already on its way. Needs the sell.cancellation scope.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        cancellationId: cancellationIdField,
        fulfillmentDetails: object({
          shippedAt: string()
            .optional()
            .describe(
              'When the item was shipped, such as 2026-12-20T10:00:00Z.',
            ),
          shipmentTrackingDetails: array(
            object({
              shipmentTrackingNumber: string()
                .min(1)
                .describe('The tracking number of the package.'),
              shippingCarrierCode: string()
                .min(1)
                .describe("eBay's carrier code, such as UPS."),
            }),
          )
            .optional()
            .describe('One entry per package.'),
        })
          .optional()
          .describe('Proof that the item was shipped.'),
      }),
    },
    async function declineContractCancellation({
      cancellationId,
      fulfillmentDetails,
    }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'declineContractCancellation',
        query: DECLINE_CANCELLATION_MUTATION,
        input: { cancellationId, fulfillmentDetails },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/cancellation#sell-cancellation-mutation-createordercancellation */
  server.registerTool(
    'ebay_create_order_cancellation',
    {
      description:
        'Cancels a paid order for the seller and refunds the buyer. It cannot be undone, so ask the seller first. Needs the sell.cancellation scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        orderId: string()
          .min(1)
          .describe('The order ID, from ebay_get_orders.'),
        contractCancellationReason: cancellationReasonField,
        relistAllItems: relistField,
      }),
    },
    async function createOrderCancellation({
      orderId,
      contractCancellationReason,
      relistAllItems,
    }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'createOrderCancellation',
        query: CANCEL_ORDER_MUTATION,
        input: { orderId, contractCancellationReason, relistAllItems },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/cancellation#sell-cancellation-mutation-createitemcommitmentcancellation */
  server.registerTool(
    'ebay_create_item_commitment_cancellation',
    {
      description:
        'Cancels a sale the buyer has not paid for yet, called an item commitment. It cannot be undone, so ask the seller first. Needs the sell.cancellation scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        itemCommitmentId: string()
          .min(1)
          .describe(
            'The unpaid sale, from itemCommitments in ebay_run_graphql_query.',
          ),
        contractCancellationReason: cancellationReasonField,
        relistItem: relistField,
      }),
    },
    async function createItemCommitmentCancellation({
      itemCommitmentId,
      contractCancellationReason,
      relistItem,
    }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'createItemCommitmentCancellation',
        query: CANCEL_ITEM_COMMITMENT_MUTATION,
        input: { itemCommitmentId, contractCancellationReason, relistItem },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/cancellation#sell-cancellation-mutation-createpurchasequotecancellation */
  server.registerTool(
    'ebay_create_purchase_quote_cancellation',
    {
      description:
        'Cancels a combined invoice, called a purchase quote, together with every unpaid sale in it. It cannot be undone, so ask the seller first. Needs the sell.cancellation scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        purchaseQuoteId: string()
          .min(1)
          .describe('The ID that ebay_create_purchase_quote returned.'),
        contractCancellationReason: cancellationReasonField,
        relistAllItems: relistField,
      }),
    },
    async function createPurchaseQuoteCancellation({
      purchaseQuoteId,
      contractCancellationReason,
      relistAllItems,
    }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'createPurchaseQuoteCancellation',
        query: CANCEL_PURCHASE_QUOTE_MUTATION,
        input: { purchaseQuoteId, contractCancellationReason, relistAllItems },
      });

      return createToolReply(ebayReply);
    },
  );
}
