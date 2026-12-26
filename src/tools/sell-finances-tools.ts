import type { McpServer } from '@modelcontextprotocol/server';
import { object, string } from 'zod';

import type { EbayClient } from '../ebay/ebay-client.js';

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
        'This method returns detailed order-level financial data for each order associated with a seller account.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: string()
          .optional()
          .describe(
            'This parameter can be used to filter orders created within a specified date range.',
          ),
        limit: string()
          .optional()
          .describe(
            'This parameter configures the number of orders to return per page of the result set.',
          ),
        offset: string()
          .optional()
          .describe(
            'This parameter can be used to specify the number of records to skip before returning results.',
          ),
        sort: string()
          .optional()
          .describe(
            'This parameter can be used to specify the sort order of the results.',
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/finances/resources/order_earnings/methods/getOrderEarningsById */
  server.registerTool(
    'ebay_get_order_earnings_by_id',
    {
      description:
        'This method returns detailed order-level financial data including order earnings, gross amount, expenses, and refunds.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        orderId: string()
          .min(1)
          .describe(
            'This path parameter identifies the specific order for which earnings information is requested.',
          ),
      }),
    },
    async function getOrderEarningsById({ orderId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FINANCES_API_PATH}/order_earnings/${encodeURIComponent(orderId)}`,
        tokenKind: 'user',
        host: 'apiz',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/finances/resources/order_earnings/methods/getOrderEarningsSummary */
  server.registerTool(
    'ebay_get_order_earnings_summary',
    {
      description:
        'This method returns a summarized view of order earnings information for one or more orders associated with a seller account.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: string()
          .optional()
          .describe(
            'This parameter can be used to filter orders created within a specified date range.',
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
          .describe(
            'This path parameter is used to specify the unique identifier of the payout being retrieved.',
          ),
      }),
    },
    async function getPayout({ payoutId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FINANCES_API_PATH}/payout/${encodeURIComponent(payoutId)}`,
        tokenKind: 'user',
        host: 'apiz',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
            'The filter types that can be used here are discussed below.',
          ),
        limit: string()
          .optional()
          .describe(
            'The number of payouts to return per page of the result set. Use this parameter in conjunction with the offset parameter to control the pagination of the output.',
          ),
        offset: string()
          .optional()
          .describe(
            'This integer value indicates the actual position that the first payout returned on the current page has in the results set.',
          ),
        sort: string()
          .optional()
          .describe(', most recent payouts returned first).'),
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
            'The two filter types that can be used here are discussed below.',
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
            'Numerous filters are available for the getTransactions method, and these filters are discussed below.',
          ),
        limit: string()
          .optional()
          .describe(
            'The number of monetary transactions to return per page of the result set.',
          ),
        offset: string()
          .optional()
          .describe(
            'This integer value indicates the actual position that the first monetary transaction returned on the current page has in the results set.',
          ),
        sort: string()
          .optional()
          .describe(
            'e, most recent transactions returned first). , oldest transactions first), you would include the sort query parameter and set its value to transactionDate.',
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
            'Numerous filters are available for the getTransactionSummary method, and these filters are discussed below.',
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
            'This path parameter is used to specify the unique identifier of the TRANSFER transaction type you wish to retrieve.',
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
            'This required field specifies which results to return in the response.',
          ),
        limit: string()
          .optional()
          .describe(
            'Sets the maximum number of records to return per page of data.',
          ),
        offset: string()
          .optional()
          .describe(
            'Specifies the number of records to skip in the result set. This is used with the limit field to control the pagination of the output.',
          ),
        sort: string()
          .optional()
          .describe(
            'By default, transactions that match the input criteria are sorted in descending order according to the transaction date (most recent transactions returned…',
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
