import type { McpServer } from '@modelcontextprotocol/server';
import { boolean, enum as choice, int, looseObject, object, string } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';
import { POST_ORDER_API_PATH } from './api-path.js';

const RETURN_ID_DESCRIPTION = 'The id of the return.';

const TEXT_DESCRIPTION =
  'eBay Text, for example {"content":"Thanks for sending it back."}.';

const FIELDGROUPS_DESCRIPTION = 'How much detail to return.';

export function registerPostOrderReturnTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/Devzone/post-order/post-order_v2_return__post.html */
  server.registerTool(
    'ebay_create_return_request',
    {
      description:
        'Opens a return request as the buyer. The seller is told; ask the user first. Uses the Post-Order call createReturnRequest.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        returnRequest: looseObject({})
          .optional()
          .describe(
            'eBay ReturnRequestType, needed unless draftId is given: itemId, transactionId, reason, returnQuantity, type (only MONEY_BACK), and optionally comments, carrier and requestType. Example {"itemId":"1","transactionId":"2","reason":"NOT_AS_DESCRIBED","returnQuantity":1,"type":"MONEY_BACK"}.',
          ),
        draftId: string()
          .optional()
          .describe('The draft to turn into a real return request.'),
        fieldgroups: choice(['NONE', 'SUMMARY', 'FULL'])
          .optional()
          .describe(FIELDGROUPS_DESCRIPTION),
      }),
    },
    async function createReturnRequest({
      returnRequest,
      draftId,
      fieldgroups,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${POST_ORDER_API_PATH}/return`,
        tokenKind: 'user',
        tokenPrefix: 'IAF',
        query: { fieldgroups },
        document: { returnRequest, draftId },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/Devzone/post-order/post-order_v2_return-returnid__get.html */
  server.registerTool(
    'ebay_get_return',
    {
      description:
        'Gets one return with its status and history. Uses the Post-Order call getReturn.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        returnId: string().min(1).describe(RETURN_ID_DESCRIPTION),
        fieldgroups: choice(['NONE', 'SUMMARY', 'FULL'])
          .optional()
          .describe(FIELDGROUPS_DESCRIPTION),
      }),
    },
    async function getReturn({ returnId, fieldgroups }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${POST_ORDER_API_PATH}/return/${encodeURIComponent(returnId)}`,
        tokenKind: 'user',
        tokenPrefix: 'IAF',
        query: { fieldgroups },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/Devzone/post-order/post-order_v2_return_search__get.html */
  server.registerTool(
    'ebay_search_returns',
    {
      description:
        'Searches returns by order, listing, state, date or who started them. Uses the Post-Order call searchReturns.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        returnId: string()
          .optional()
          .describe('Return only this return; other filters are ignored.'),
        orderId: string().optional().describe('Only returns on this order.'),
        itemId: string().optional().describe('Only returns on this listing.'),
        transactionId: string()
          .optional()
          .describe('Only this line item. Needs itemId too.'),
        returnState: choice([
          'RETURN_STARTED',
          'ITEM_SHIPPED',
          'ITEM_DELIVERED',
          'CLOSED',
          'ALL_OPEN_REPLACEMENT',
          'ALL_OPEN',
          'ALL_OPEN_RETURN',
          'SELLER_ACTION_DUE',
          'SELLER_ACTION_OVERDUE',
          'SELLER_NO_ACTION',
          'EBAY_PLUS',
          'UNKNOWN',
        ])
          .optional()
          .describe('A group of return states.'),
        states: string()
          .optional()
          .describe(
            'One exact state, such as RETURN_REQUESTED, ITEM_READY_TO_SHIP, ITEM_SHIPPED, ITEM_DELIVERED or REFUND_INITIATED.',
          ),
        role: choice(['BUYER', 'SELLER'])
          .optional()
          .describe('Who started the return action.'),
        creationDateRangeFrom: string()
          .optional()
          .describe('Created at or after this ISO 8601 date and time.'),
        creationDateRangeTo: string()
          .optional()
          .describe('Created at or before this ISO 8601 date and time.'),
        sort: string()
          .optional()
          .describe(
            'ACTUAL_AMOUNT, BUYER_LOGIN_NAME, ESTIMATED_AMOUNT, FILING_DATE, REASON, REFUND_DUE_DATE, RETURN_ID or STATUS, with - in front for descending.',
          ),
        limit: int()
          .min(1)
          .max(200)
          .optional()
          .describe('Results per page, up to 200. eBay uses 25 when left out.'),
        offset: int().min(0).optional().describe('How many results to skip.'),
      }),
    },
    async function searchReturns({
      returnId,
      orderId,
      itemId,
      transactionId,
      returnState,
      states,
      role,
      creationDateRangeFrom,
      creationDateRangeTo,
      sort,
      limit,
      offset,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${POST_ORDER_API_PATH}/return/search`,
        tokenKind: 'user',
        tokenPrefix: 'IAF',
        query: {
          return_id: returnId,
          order_id: orderId,
          item_id: itemId,
          transaction_id: transactionId,
          return_state: returnState,
          states,
          role,
          creation_date_range_from: creationDateRangeFrom,
          creation_date_range_to: creationDateRangeTo,
          sort,
          limit,
          offset,
        },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/Devzone/post-order/post-order_v2_return-returnid_escalate__post.html */
  server.registerTool(
    'ebay_escalate_return',
    {
      description:
        'Escalates a return to an eBay case, which cannot be undone; ask the seller first. Prefer ebay_submit_return_referral. Uses the Post-Order call escalateReturn.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        returnId: string().min(1).describe(RETURN_ID_DESCRIPTION),
        reason: string()
          .optional()
          .describe(
            'Why, such as SELLER_NO_RESPONSE, NO_REFUND_RECEIVED, BUYER_RETURNED_WRONG_ITEM, ITEM_NOT_RECEIVED, RECEIVED_DAMAGED_ITEM or OTHER.',
          ),
        comments: looseObject({}).optional().describe(TEXT_DESCRIPTION),
      }),
    },
    async function escalateReturn({ returnId, reason, comments }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${POST_ORDER_API_PATH}/return/${encodeURIComponent(returnId)}/escalate`,
        tokenKind: 'user',
        tokenPrefix: 'IAF',
        document: { reason, comments },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/Devzone/post-order/post-order_v2_return-returnid_decide__post.html */
  server.registerTool(
    'ebay_process_return_request',
    {
      description:
        'Acts on a return, such as approving, declining or offering a partial refund. It can spend money and cannot be undone; ask the seller first. Prefer ebay_approve_return, ebay_decline_return or ebay_process_return_refund. Uses the Post-Order call processReturnRequest.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        returnId: string().min(1).describe(RETURN_ID_DESCRIPTION),
        decision: choice([
          'PROVIDE_RMA',
          'APPROVE',
          'APPROVE_WITHOUT_EBAY_LABEL',
          'DECLINE',
          'OFFER_RETURN',
          'OFFER_RETURN_WITHOUT_LABEL',
          'OFFER_PARTIAL_REFUND',
          'ACCEPT_PARTIAL_REFUND',
          'DECLINE_PARTIAL_REFUND',
          'OFFER_REPLACEMENT',
          'ACCEPT_REPLACEMENT_OFFER',
          'DECLINE_REPLACEMENT_OFFER',
          'UNKNOWN',
        ]).describe(
          'What to do. Which ones work depends on the state of the return.',
        ),
        comments: looseObject({}).optional().describe(TEXT_DESCRIPTION),
        keepOriginalItem: boolean()
          .optional()
          .describe('True to let the buyer keep the item.'),
        partialRefundAmount: looseObject({})
          .optional()
          .describe(
            'The partial refund offered, for example {"value":5,"currency":"USD"}.',
          ),
        rmaNumber: string()
          .optional()
          .describe('The return merchandise authorization number.'),
        rmaProvided: boolean()
          .optional()
          .describe('True when you gave the buyer an RMA number.'),
      }),
    },
    async function processReturnRequest({
      returnId,
      rmaNumber,
      rmaProvided,
      ...decisionFields
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${POST_ORDER_API_PATH}/return/${encodeURIComponent(returnId)}/decide`,
        tokenKind: 'user',
        tokenPrefix: 'IAF',
        document: {
          ...decisionFields,
          RMANumber: rmaNumber,
          rMAProvided: rmaProvided,
        },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/Devzone/post-order/post-order_v2_return-returnid_mark_as_received__post.html */
  server.registerTool(
    'ebay_mark_return_item_received',
    {
      description:
        'Marks a returned item as received. The buyer is told and it cannot be undone; ask the seller first. Prefer ebay_record_return_received. Uses the Post-Order call markItemReceived.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        returnId: string().min(1).describe(RETURN_ID_DESCRIPTION),
        comments: looseObject({}).optional().describe(TEXT_DESCRIPTION),
      }),
    },
    async function markItemReceived({ returnId, comments }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${POST_ORDER_API_PATH}/return/${encodeURIComponent(returnId)}/mark_as_received`,
        tokenKind: 'user',
        tokenPrefix: 'IAF',
        document: { comments },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/Devzone/post-order/post-order_v2_return-returnid_issue_refund__post.html */
  server.registerTool(
    'ebay_issue_return_refund',
    {
      description:
        'Refunds the buyer for a return. It spends money and cannot be undone; ask the seller first. Prefer ebay_process_return_refund. Uses the Post-Order call issueReturnRefund.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        returnId: string().min(1).describe(RETURN_ID_DESCRIPTION),
        refundDetail: looseObject({}).describe(
          'eBay RefundDetailType: itemizedRefundDetail (refundAmount and refundFeeType for each) and totalAmount. Example {"itemizedRefundDetail":[{"refundFeeType":"PURCHASE_PRICE","refundAmount":{"value":5,"currency":"USD"}}],"totalAmount":{"value":5,"currency":"USD"}}.',
        ),
        comments: looseObject({}).optional().describe(TEXT_DESCRIPTION),
        relistItem: boolean()
          .optional()
          .describe('True to relist the returned item after the refund.'),
      }),
    },
    async function issueReturnRefund({ returnId, ...refund }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${POST_ORDER_API_PATH}/return/${encodeURIComponent(returnId)}/issue_refund`,
        tokenKind: 'user',
        tokenPrefix: 'IAF',
        document: refund,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/Devzone/post-order/post-order_v2_return-returnid_send_message__post.html */
  server.registerTool(
    'ebay_post_order_send_return_message',
    {
      description:
        'Sends a message to the other party on a return; ask the seller first. Prefer ebay_send_return_message. Uses the Post-Order call sendReturnMessage.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        returnId: string().min(1).describe(RETURN_ID_DESCRIPTION),
        message: looseObject({}).describe(TEXT_DESCRIPTION),
      }),
    },
    async function sendReturnMessage({ returnId, message }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${POST_ORDER_API_PATH}/return/${encodeURIComponent(returnId)}/send_message`,
        tokenKind: 'user',
        tokenPrefix: 'IAF',
        document: { message },
      });
      return createToolReply(ebayReply);
    },
  );
}
