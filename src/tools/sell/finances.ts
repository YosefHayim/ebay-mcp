import type { McpServer } from '@modelcontextprotocol/server';
import { object, string, int } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';

const FINANCES_API_PATH = '/sell/finances/v1';

function registerOrderEarningsTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/finances/resources/order_earnings/methods/getOrderEarnings */
  server.registerTool(
    'ebay_get_order_earnings',
    {
      description:
        'Lists earnings per order: gross amount, expenses and refunds. Needs eBay approval, only for US, China or Hong Kong sellers paid in USD.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: string()
          .optional()
          .describe(
            'By order creation date only: orderCreationDate:[2024-10-23T00:00:01.000Z..2024-11-09T00:00:01.000Z] (UTC). Left out, returns the past year.',
          ),
        limit: int()
          .min(1)
          .max(200)
          .optional()
          .describe('Orders per page. Default 20, maximum 200.'),
        offset: int()
          .min(0)
          .max(10_000)
          .optional()
          .describe('Orders to skip, starting at 0. Default 0, maximum 10000.'),
        sort: string()
          .optional()
          .describe(
            'Only by order creation date: orderCreationDate. Left out, oldest orders come first.',
          ),
      }),
    },
    async function getOrderEarnings({ filter, limit, offset, sort }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FINANCES_API_PATH}/order_earnings`,
        tokenKind: 'user',
        host: 'apiz',
        query: { filter, limit, offset, sort },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/finances/resources/order_earnings/methods/getOrderEarningsById */
  server.registerTool(
    'ebay_get_order_earnings_by_id',
    {
      description:
        "Returns one order's earnings, gross amount, expenses and refunds. Needs eBay approval, only for US, China or Hong Kong sellers paid in USD.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        orderId: string()
          .min(1)
          .describe('The order ID, from ebay_get_order_earnings.'),
      }),
    },
    async function getOrderEarningsById({ orderId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FINANCES_API_PATH}/order_earnings/${encodeURIComponent(orderId)}`,
        tokenKind: 'user',
        host: 'apiz',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/finances/resources/order_earnings/methods/getOrderEarningsSummary */
  server.registerTool(
    'ebay_get_order_earnings_summary',
    {
      description:
        'Returns total order earnings after expenses and refunds. Needs eBay approval, only for US, China or Hong Kong sellers paid in USD.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: string()
          .optional()
          .describe(
            'By order creation date only: orderCreationDate:[2024-10-23T00:00:01.000Z..2024-11-09T00:00:01.000Z] (UTC). Left out, returns the past year.',
          ),
      }),
    },
    async function getOrderEarningsSummary({ filter }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FINANCES_API_PATH}/order_earnings_summary`,
        tokenKind: 'user',
        host: 'apiz',
        query: { filter },
      });
      return createToolReply(ebayReply);
    },
  );
}

function registerPayoutTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/sell/finances/resources/payout/methods/getPayout */
  server.registerTool(
    'ebay_get_payout',
    {
      description:
        'Returns the details of one payout to the seller by its payout ID, which ebay_get_payouts lists.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        payoutId: string()
          .min(1)
          .describe('The payout ID, from ebay_get_payouts or Seller Hub.'),
      }),
    },
    async function getPayout({ payoutId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FINANCES_API_PATH}/payout/${encodeURIComponent(payoutId)}`,
        tokenKind: 'user',
        host: 'apiz',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/finances/resources/payout/methods/getPayouts */
  server.registerTool(
    'ebay_get_payouts',
    {
      description:
        "Lists the seller's payouts, filtered by date range or payout state. Use ebay_get_payout_summary for totals only.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: string()
          .optional()
          .describe(
            'By date: payoutDate:[2024-12-17T00:00:01.000Z..2024-12-24T00:00:01.000Z] (last 5 years, span up to 36 months). By state: payoutStatus:{SUCCEEDED} (one only). Also lastAttemptedPayoutDate:[start..end], only with payoutStatus:{RETRYABLE_FAILED}; payoutReference:{id}, mainland China only. Joining several with a comma is not confirmed. Left out, returns all states for 5 years.',
          ),
        limit: int()
          .min(1)
          .max(200)
          .optional()
          .describe(
            'The number of payouts to return per page of the result set. Use this parameter in conjunction with the offset parameter to control the pagination of the output.',
          ),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'Payouts to skip, starting at 0. Default 0; keep under 5000 to avoid slow replies.',
          ),
        sort: string()
          .optional()
          .describe(
            'payoutDate, or lastAttemptedPayoutDate for failed retryable payouts, gives oldest first. Left out, newest first.',
          ),
      }),
    },
    async function getPayouts({ filter, limit, offset, sort }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FINANCES_API_PATH}/payout`,
        tokenKind: 'user',
        host: 'apiz',
        query: { filter, limit, offset, sort },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/finances/resources/payout/methods/getPayoutSummary */
  server.registerTool(
    'ebay_get_payout_summary',
    {
      description:
        "Returns totals for the seller's payouts: how many payouts, how many transactions in them, and their total value.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: string()
          .optional()
          .describe(
            'By date: payoutDate:[2024-12-17T00:00:01.000Z..2024-12-24T00:00:01.000Z] (last 5 years, span up to 36 months). By state: payoutStatus:{SUCCEEDED} (one only). Joining both with a comma is not confirmed. Left out, covers all states for 5 years.',
          ),
      }),
    },
    async function getPayoutSummary({ filter }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FINANCES_API_PATH}/payout_summary`,
        tokenKind: 'user',
        host: 'apiz',
        query: { filter },
      });
      return createToolReply(ebayReply);
    },
  );
}

function registerSellerFundsSummaryTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/finances/resources/seller_funds_summary/methods/getSellerFundsSummary */
  server.registerTool(
    'ebay_get_seller_funds_summary',
    {
      description:
        "Returns the seller's money that has not been paid out yet: available, processing and on hold, with the total of all three.",
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function getSellerFundsSummary() {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FINANCES_API_PATH}/seller_funds_summary`,
        tokenKind: 'user',
        host: 'apiz',
      });
      return createToolReply(ebayReply);
    },
  );
}

function registerTransactionTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/sell/finances/resources/transaction/methods/getTransactions */
  server.registerTool(
    'ebay_get_transactions',
    {
      description:
        "Lists the seller's money transactions, such as sales and refunds, filtered for example by type and date. Use ebay_get_transaction_summary for totals only.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: string()
          .optional()
          .describe(
            'By date: transactionDate:[2024-10-23T00:00:01.000Z..2024-11-09T00:00:01.000Z] (last 5 years, span up to 36 months). Also transactionType:{SALE}, transactionStatus:{PAYOUT} (sales only), buyerUsername:{buyer1234}, payoutId:{id}, orderId:{id} (sales), transactionId:{id} (non-sales, needs transactionType), payoutReference:{id} (mainland China). eBay documents one filter per request, plus transactionType with transactionId; joining them with a comma is not confirmed. Left out, returns 5 years.',
          ),
        limit: int()
          .min(1)
          .max(1000)
          .optional()
          .describe(
            'The number of monetary transactions to return per page of the result set.',
          ),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'Transactions to skip, starting at 0. Default 0; keep under 5000 to avoid slow replies.',
          ),
        sort: string()
          .optional()
          .describe(
            'Only by date: transactionDate gives oldest first. Left out, newest first.',
          ),
      }),
    },
    async function getTransactions({ filter, limit, offset, sort }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FINANCES_API_PATH}/transaction`,
        tokenKind: 'user',
        host: 'apiz',
        query: { filter, limit, offset, sort },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/finances/resources/transaction/methods/getTransactionSummary */
  server.registerTool(
    'ebay_get_transaction_summary',
    {
      description:
        "Returns totals for the seller's money transactions, including the number and amount of payments on hold.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: string()
          .optional()
          .describe(
            'Required: transactionStatus, such as transactionStatus:{PAYOUT}. Optional: transactionDate:[2024-10-23T00:00:01.000Z..2024-11-09T00:00:01.000Z] (last 5 years, span up to 36 months), transactionType:{SALE}, buyerUsername:{buyer1234}, payoutId:{id}, orderId:{id} (sales), transactionId:{id} (non-sales, needs transactionType). eBay documents one filter per request, plus transactionType with transactionId; joining them with a comma is not confirmed.',
          ),
      }),
    },
    async function getTransactionSummary({ filter }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FINANCES_API_PATH}/transaction_summary`,
        tokenKind: 'user',
        host: 'apiz',
        query: { filter },
      });
      return createToolReply(ebayReply);
    },
  );
}

function registerTransferTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/sell/finances/resources/transfer/methods/getTransfer */
  server.registerTool(
    'ebay_get_transfer',
    {
      description:
        'Returns one TRANSFER transaction: money the seller paid to eBay to cover a charge, such as a buyer refund eBay paid first.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        transferId: string()
          .min(1)
          .describe(
            'The transactionId of a TRANSFER, from ebay_get_transactions with filter transactionType:{TRANSFER}.',
          ),
      }),
    },
    async function getTransfer({ transferId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FINANCES_API_PATH}/transfer/${encodeURIComponent(transferId)}`,
        tokenKind: 'user',
        host: 'apiz',
      });
      return createToolReply(ebayReply);
    },
  );
}

function registerBillingActivityTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/finances/resources/billing_activity/methods/getBillingActivities */
  server.registerTool(
    'ebay_get_billing_activities',
    {
      description:
        "Lists the seller's billing activities, filtered by date range, activity ID, listing ID or order ID.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: string()
          .optional()
          .describe(
            "Required, exactly one of: transactionDate:[2025-10-01T00:00:00Z..2025-10-31T23:59:59Z] (start at most 120 days ago), orderId:{id}, listingId:{id}, or activityId:{id} (a billingTransactionId from this tool's results).",
          ),
        limit: int()
          .min(1)
          .max(200)
          .optional()
          .describe(
            'Sets the maximum number of records to return per page of data.',
          ),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'Specifies the number of records to skip in the result set. This is used with the limit field to control the pagination of the output.',
          ),
        sort: string()
          .optional()
          .describe(
            'Only by date: transactionDate gives oldest first. Left out, newest first.',
          ),
      }),
    },
    async function getBillingActivities({ filter, limit, offset, sort }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FINANCES_API_PATH}/billing_activity`,
        tokenKind: 'user',
        query: { filter, limit, offset, sort },
      });
      return createToolReply(ebayReply);
    },
  );
}

export function registerSellFinancesTools(
  server: McpServer,
  client: EbayClient,
): void {
  registerOrderEarningsTools(server, client);
  registerPayoutTools(server, client);
  registerSellerFundsSummaryTools(server, client);
  registerTransactionTools(server, client);
  registerTransferTools(server, client);
  registerBillingActivityTools(server, client);
}
