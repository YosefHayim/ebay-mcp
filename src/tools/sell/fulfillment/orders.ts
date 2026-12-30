import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string, int } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { FULFILLMENT_API_PATH } from './api-path.js';

export function registerOrderTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/fulfillment/resources/order/methods/getOrder */
  server.registerTool(
    'ebay_get_order',
    {
      description:
        'Use this call to retrieve the contents of an order based on its unique identifier, orderId.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        fieldGroups: string()
          .optional()
          .describe(
            'Send TAX_BREAKDOWN to also get a breakdown of taxes and fees. No other value is supported.',
          ),
        orderId: string()
          .min(1)
          .describe('The order ID, from ebay_get_orders.'),
      }),
    },
    async function getOrder({ fieldGroups, orderId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FULFILLMENT_API_PATH}/order/${encodeURIComponent(orderId)}`,
        tokenKind: 'user',
        query: { fieldGroups },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/fulfillment/resources/order/methods/getOrders */
  server.registerTool(
    'ebay_get_orders',
    {
      description:
        'Use this method to search for and retrieve one or more orders based on their creation date, last modification date, or fulfillment status using the filter parameter.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        fieldGroups: string()
          .optional()
          .describe(
            'Send TAX_BREAKDOWN to also get a breakdown of taxes and fees. No other value is supported.',
          ),
        filter: string()
          .optional()
          .describe(
            'By creationdate:[2016-02-21T08:25:43.511Z..2016-04-21T08:25:43.511Z] or lastmodifieddate (same form), up to 2 years back. By orderfulfillmentstatus:{NOT_STARTED|IN_PROGRESS} or {FULFILLED|IN_PROGRESS}. Join with a comma. Without it, orders of the last 90 days. Ignored when orderIds is sent.',
          ),
        limit: int()
          .min(1)
          .max(200)
          .optional()
          .describe(
            'The number of orders to return per page of the result set. Use this parameter in conjunction with the offset parameter to control the pagination of the output.',
          ),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'Specifies the number of orders to skip in the result set before returning the first order in the paginated response.',
          ),
        orderIds: string()
          .optional()
          .describe(
            'A comma-separated list of the unique identifiers of the orders to retrieve (maximum 50).',
          ),
      }),
    },
    async function getOrders({ fieldGroups, filter, limit, offset, orderIds }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FULFILLMENT_API_PATH}/order`,
        tokenKind: 'user',
        query: { fieldGroups, filter, limit, offset, orderIds },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/fulfillment/resources/order/methods/issueRefund */
  server.registerTool(
    'ebay_issue_refund',
    {
      description:
        "Refunds the buyer of an order, in full or in part, with the seller's money. Ask the seller first. Sellers in the EU and UK need a signing key for this.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        orderId: string()
          .min(1)
          .describe('The ID of the order to refund, from ebay_get_orders.'),
        issueRefundRequest: looseObject({}).describe(
          'eBay IssueRefundRequest. Required: reasonForRefund, plus orderLevelRefundAmount (whole order) or refundItems (line items). Such as {"reasonForRefund": "BUYER_CANCEL", "orderLevelRefundAmount": {"currency": "USD", "value": "10.00"}}.',
        ),
      }),
    },
    async function issueRefund({ orderId, issueRefundRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${FULFILLMENT_API_PATH}/order/${encodeURIComponent(orderId)}/issue_refund`,
        tokenKind: 'user',
        document: issueRefundRequest,
      });
      return createToolReply(ebayReply);
    },
  );
}
