import type { McpServer } from '@modelcontextprotocol/server';
import {
  array,
  boolean,
  enum as choice,
  int,
  looseObject,
  object,
  string,
} from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';
import { POST_ORDER_API_PATH } from './api-path.js';

const CANCEL_ID_DESCRIPTION = 'The id of the cancellation request.';

const DATE_TIME_DESCRIPTION =
  'eBay DateTime, for example {"value":"2026-01-31T10:00:00.000Z"}.';

export function registerPostOrderCancellationTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/Devzone/post-order/post-order_v2_cancellation_check_eligibility__post.html */
  server.registerTool(
    'ebay_check_cancellation_eligibility',
    {
      description:
        'Checks whether an order can be cancelled. Changes nothing. Uses the Post-Order call checkCancellationEligibility.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        legacyOrderId: string()
          .min(1)
          .describe('The id of the order to check.'),
      }),
    },
    async function checkCancellationEligibility({ legacyOrderId }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${POST_ORDER_API_PATH}/cancellation/check_eligibility`,
        tokenKind: 'user',
        tokenPrefix: 'IAF',
        document: { legacyOrderId },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/Devzone/post-order/post-order_v2_cancellation-cancelid__get.html */
  server.registerTool(
    'ebay_get_cancellation',
    {
      description:
        'Gets one order cancellation request with its status and history. Uses the Post-Order call getCancellation.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        cancelId: string().min(1).describe(CANCEL_ID_DESCRIPTION),
        fieldgroups: choice(['SUMMARY', 'FULL'])
          .optional()
          .describe('How much detail to return. eBay uses FULL when left out.'),
      }),
    },
    async function getCancellation({ cancelId, fieldgroups }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${POST_ORDER_API_PATH}/cancellation/${encodeURIComponent(cancelId)}`,
        tokenKind: 'user',
        tokenPrefix: 'IAF',
        query: { fieldgroups },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/Devzone/post-order/post-order_v2_cancellation__post.html */
  server.registerTool(
    'ebay_create_cancellation_request',
    {
      description:
        'Starts an order cancellation, which can refund the buyer and cannot be undone; ask the seller first. Prefer ebay_create_order_cancellation. Uses the Post-Order call createCancellationRequest.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        legacyOrderId: string().min(1).describe('The id of the order.'),
        cancelReason: string()
          .optional()
          .describe(
            'Why, such as OUT_OF_STOCK_OR_CANNOT_FULFILL, BUYER_ASKED_CANCEL, ADDRESS_ISSUES, ORDER_UNPAID, ORDER_MISTAKE or OTHER.',
          ),
        buyerPaid: boolean()
          .optional()
          .describe('True when the buyer already paid and is due a refund.'),
        buyerPaidDate: looseObject({})
          .optional()
          .describe(DATE_TIME_DESCRIPTION),
        relistLineItem: array(looseObject({}))
          .optional()
          .describe(
            'Line items to relist, each with itemId, transactionId and quantity.',
          ),
      }),
    },
    async function createCancellationRequest(cancellationRequest) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${POST_ORDER_API_PATH}/cancellation`,
        tokenKind: 'user',
        tokenPrefix: 'IAF',
        document: cancellationRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/Devzone/post-order/post-order_v2_cancellation_search__get.html */
  server.registerTool(
    'ebay_search_cancellations',
    {
      description:
        'Searches order cancellation requests by order, listing, date or who started them. Uses the Post-Order call searchCancellations.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        cancelId: string()
          .optional()
          .describe(
            'Return only this cancellation; other filters are ignored.',
          ),
        legacyOrderId: string()
          .optional()
          .describe('Only cancellations of this order.'),
        itemId: string()
          .optional()
          .describe('Only cancellations of this listing.'),
        transactionId: string()
          .optional()
          .describe('Only this line item. Needs itemId too.'),
        creationDateRangeFrom: string()
          .optional()
          .describe('Created at or after this ISO 8601 date and time.'),
        creationDateRangeTo: string()
          .optional()
          .describe('Created at or before this ISO 8601 date and time.'),
        role: choice(['BUYER', 'SELLER'])
          .optional()
          .describe('Who started the cancellation.'),
        sort: choice([
          'CANCEL_ID',
          '-CANCEL_ID',
          'CANCEL_REQUEST_DATE',
          '-CANCEL_REQUEST_DATE',
        ])
          .optional()
          .describe('The order of the results. - means descending.'),
        limit: int()
          .min(1)
          .max(500)
          .optional()
          .describe('Results per page, up to 500. eBay uses 10 when left out.'),
        offset: int().min(0).optional().describe('How many results to skip.'),
      }),
    },
    async function searchCancellations({
      cancelId,
      legacyOrderId,
      itemId,
      transactionId,
      creationDateRangeFrom,
      creationDateRangeTo,
      role,
      sort,
      limit,
      offset,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${POST_ORDER_API_PATH}/cancellation/search`,
        tokenKind: 'user',
        tokenPrefix: 'IAF',
        query: {
          cancel_id: cancelId,
          legacy_order_id: legacyOrderId,
          item_id: itemId,
          transaction_id: transactionId,
          creation_date_range_from: creationDateRangeFrom,
          creation_date_range_to: creationDateRangeTo,
          role,
          sort,
          limit,
          offset,
        },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/Devzone/post-order/post-order_v2_cancellation-cancelid_approve__post.html */
  server.registerTool(
    'ebay_approve_cancellation',
    {
      description:
        "Approves a buyer's request to cancel an order, which refunds a paid order and cannot be undone; ask the seller first. Prefer ebay_approve_contract_cancellation. Uses the Post-Order call approveCancellation.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        cancelId: string().min(1).describe(CANCEL_ID_DESCRIPTION),
      }),
    },
    async function approveCancellation({ cancelId }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${POST_ORDER_API_PATH}/cancellation/${encodeURIComponent(cancelId)}/approve`,
        tokenKind: 'user',
        tokenPrefix: 'IAF',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/Devzone/post-order/post-order_v2_cancellation-cancelid_reject__post.html */
  server.registerTool(
    'ebay_reject_cancellation',
    {
      description:
        "Rejects a buyer's request to cancel an order, for example because it already shipped. The buyer is told; ask the seller first. Prefer ebay_decline_contract_cancellation. Uses the Post-Order call rejectCancellation.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        cancelId: string().min(1).describe(CANCEL_ID_DESCRIPTION),
        shipmentDate: looseObject({})
          .optional()
          .describe(DATE_TIME_DESCRIPTION),
        trackingNumber: string()
          .optional()
          .describe('The tracking number of the shipped package.'),
      }),
    },
    async function rejectCancellation({
      cancelId,
      shipmentDate,
      trackingNumber,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${POST_ORDER_API_PATH}/cancellation/${encodeURIComponent(cancelId)}/reject`,
        tokenKind: 'user',
        tokenPrefix: 'IAF',
        document: { shipmentDate, trackingNumber },
      });
      return createToolReply(ebayReply);
    },
  );
}
