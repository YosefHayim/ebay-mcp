import type { McpServer } from '@modelcontextprotocol/server';
import { array, enum as choice, object, string } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';

/** @see https://developer.ebay.com/develop/api/sell/sell_order allows 100 orders or unpaid sales in one call. */
const MAX_SALES_PER_CALL = 100;

const BUSINESS_ERROR = '... on BusinessError { errorCode errorMessage }';

const PAID_ORDERS = 'markPaidOrders { orderId }';

const REFUSED_ORDERS =
  'failures { inputOrderId errorCode displayMessage retryable }';

const MARK_ORDERS_PAID_MUTATION = `
mutation MarkOrdersPaid($input: MarkOrdersPaidInput!) {
  markOrdersPaid(input: $input) {
    __typename
    ${BUSINESS_ERROR}
    ... on MarkOrdersPaidSuccess { ${PAID_ORDERS} }
    ... on MarkOrdersPaidPartialFailure { ${PAID_ORDERS} ${REFUSED_ORDERS} }
    ... on MarkOrdersPaidCompleteFailure { ${REFUSED_ORDERS} }
  }
}`;

const PAID_COMMITMENTS = 'markPaidItemCommitments { itemCommitmentId }';

const REFUSED_COMMITMENTS =
  'failures { inputItemCommitmentId errorCode displayMessage retryable }';

const MARK_ITEM_COMMITMENTS_PAID_MUTATION = `
mutation MarkItemCommitmentsPaid($input: MarkItemCommitmentsPaidInput!) {
  markItemCommitmentsPaid(input: $input) {
    __typename
    ${BUSINESS_ERROR}
    ... on MarkItemCommitmentsPaidSuccess { ${PAID_COMMITMENTS} }
    ... on MarkItemCommitmentsPaidPartialFailure { ${PAID_COMMITMENTS} ${REFUSED_COMMITMENTS} }
    ... on MarkItemCommitmentsPaidCompleteFailure { ${REFUSED_COMMITMENTS} }
  }
}`;

const TAGGED_ORDERS = 'updatedOrders { orderId orderTags { tags } }';

const BULK_UPDATE_ORDER_TAGS_MUTATION = `
mutation BulkUpdateOrderTags($input: BulkUpdateOrderTagsInput!) {
  bulkUpdateOrderTags(input: $input) {
    __typename
    ${BUSINESS_ERROR}
    ... on BulkUpdateOrderTagsSuccess { ${TAGGED_ORDERS} }
    ... on BulkUpdateOrderTagsPartialFailure { ${TAGGED_ORDERS} ${REFUSED_ORDERS} }
    ... on BulkUpdateOrderTagsCompleteFailure { ${REFUSED_ORDERS} }
  }
}`;

const TAGGED_COMMITMENTS =
  'updatedItemCommitments { itemCommitmentId tags { tags } }';

const BULK_UPDATE_ITEM_COMMITMENT_TAGS_MUTATION = `
mutation BulkUpdateItemCommitmentTags($input: BulkUpdateItemCommitmentTagsInput!) {
  bulkUpdateItemCommitmentTags(input: $input) {
    __typename
    ${BUSINESS_ERROR}
    ... on BulkUpdateItemCommitmentTagsSuccess { ${TAGGED_COMMITMENTS} }
    ... on BulkUpdateItemCommitmentTagsPartialFailure { ${TAGGED_COMMITMENTS} ${REFUSED_COMMITMENTS} }
    ... on BulkUpdateItemCommitmentTagsCompleteFailure { ${REFUSED_COMMITMENTS} }
  }
}`;

const tagActionField = choice(['ADD', 'DELETE']).describe(
  'ADD to put the tag on, DELETE to take it off.',
);

const tagsField = array(choice(['acknowledged', 'unacknowledged']))
  .length(1)
  .describe('One tag: eBay supports only these two.');

export function registerSellOrderTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/develop/api/sell/sell_order#sell-sell_order-mutation-markorderspaid */
  server.registerTool(
    'ebay_mark_orders_paid',
    {
      description:
        'Marks up to 100 orders as paid, for payments made outside eBay checkout. It cannot be undone, so ask the seller first. eBay may refuse some of them: check failures. Needs the sell.order scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        orderIds: array(string().min(1))
          .min(1)
          .max(MAX_SALES_PER_CALL)
          .describe('The IDs of the orders the buyer has paid for.'),
      }),
    },
    async function markOrdersPaid({ orderIds }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'markOrdersPaid',
        query: MARK_ORDERS_PAID_MUTATION,
        input: { orderIds },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://github.com/eBay/public-api-migration-skills/blob/main/skills/order-management/references/operations/markItemCommitmentsPaid_doc.md */
  server.registerTool(
    'ebay_mark_item_commitments_paid',
    {
      description:
        'Marks up to 100 unpaid sales, called item commitments, as paid. It cannot be undone, so ask the seller first. eBay may refuse some of them: check failures. Needs the sell.commitment scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        itemCommitmentIds: array(string().min(1))
          .min(1)
          .max(MAX_SALES_PER_CALL)
          .describe(
            'The unpaid sales, from itemCommitments in ebay_run_graphql_query.',
          ),
      }),
    },
    async function markItemCommitmentsPaid({ itemCommitmentIds }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'markItemCommitmentsPaid',
        query: MARK_ITEM_COMMITMENTS_PAID_MUTATION,
        input: { itemCommitmentIds },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/sell_order#sell-sell_order-mutation-bulkupdateordertags */
  server.registerTool(
    'ebay_bulk_update_order_tags',
    {
      description:
        'Adds or removes the acknowledged tag on up to 100 orders. eBay may refuse some of them: check failures. Needs the sell.order scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        updates: array(
          object({
            orderId: string().min(1).describe('The order to tag.'),
            action: tagActionField,
            tags: tagsField,
          }),
        )
          .min(1)
          .max(MAX_SALES_PER_CALL)
          .describe('One entry per order.'),
      }),
    },
    async function bulkUpdateOrderTags({ updates }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'bulkUpdateOrderTags',
        query: BULK_UPDATE_ORDER_TAGS_MUTATION,
        input: { updates },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/sell_item_commitment#sell-sell_item_commitment-mutation-bulkupdateitemcommitmenttags */
  server.registerTool(
    'ebay_bulk_update_item_commitment_tags',
    {
      description:
        'Adds or removes the acknowledged tag on up to 100 unpaid sales, called item commitments. eBay may refuse some of them: check failures. Needs the sell.commitment scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        itemCommitmentTagUpdates: array(
          object({
            itemCommitment: string()
              .min(1)
              .describe(
                'The ID of the unpaid sale, from itemCommitments in ebay_run_graphql_query.',
              ),
            action: tagActionField,
            tags: tagsField,
          }),
        )
          .min(1)
          .max(MAX_SALES_PER_CALL)
          .describe('One entry per unpaid sale.'),
      }),
    },
    async function bulkUpdateItemCommitmentTags({ itemCommitmentTagUpdates }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'bulkUpdateItemCommitmentTags',
        query: BULK_UPDATE_ITEM_COMMITMENT_TAGS_MUTATION,
        input: { itemCommitmentTagUpdates },
      });

      return createToolReply(ebayReply);
    },
  );
}
