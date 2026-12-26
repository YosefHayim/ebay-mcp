import type { McpServer } from '@modelcontextprotocol/server';
import { array, object, string } from 'zod';

import type { EbayClient } from '../ebay/client.js';
import { createToolReply } from './tool-reply.js';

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
}
