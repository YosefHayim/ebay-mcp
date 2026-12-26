import type { McpServer } from '@modelcontextprotocol/server';
import { boolean, enum as choice, int, looseObject, object, string } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';
import { POST_ORDER_API_PATH } from './api-path.js';

const INQUIRY_ID_DESCRIPTION = 'The id of the item-not-received inquiry.';

const TEXT_DESCRIPTION =
  'eBay Text, for example {"content":"Your package is on the way."}.';

export function registerPostOrderInquiryTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/Devzone/post-order/post-order_v2_inquiry-inquiryid_send_message__post.html */
  server.registerTool(
    'ebay_send_inquiry_message',
    {
      description:
        'Sends a message to the other party on an item-not-received inquiry; ask the seller first. Prefer ebay_send_order_inquiry_message. Uses the Post-Order call sendInquiryMessage.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        inquiryId: string().min(1).describe(INQUIRY_ID_DESCRIPTION),
        message: looseObject({}).describe(TEXT_DESCRIPTION),
      }),
    },
    async function sendInquiryMessage({ inquiryId, message }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${POST_ORDER_API_PATH}/inquiry/${encodeURIComponent(inquiryId)}/send_message`,
        tokenKind: 'user',
        tokenPrefix: 'IAF',
        document: { message },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/Devzone/post-order/post-order_v2_inquiry-inquiryid_escalate__post.html */
  server.registerTool(
    'ebay_escalate_inquiry',
    {
      description:
        'Escalates an item-not-received inquiry to an eBay case, which cannot be undone; ask the seller first. Prefer ebay_submit_order_inquiry_referral. Uses the Post-Order call escalateInquiry.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        inquiryId: string().min(1).describe(INQUIRY_ID_DESCRIPTION),
        comments: looseObject({}).describe(TEXT_DESCRIPTION),
        escalateInquiryReason: choice([
          'SELLER_NORESPONSE',
          'TROUBLE_COMMUNICATION',
          'NOT_RECEIVED',
          'NO_REFUND',
          'BUYER_UNHAPPY',
          'BUYER_TROUBLE',
          'SHIPPED_ITEM',
          'OTHERS',
        ])
          .optional()
          .describe('Why the inquiry is escalated.'),
      }),
    },
    async function escalateInquiry({
      inquiryId,
      comments,
      escalateInquiryReason,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${POST_ORDER_API_PATH}/inquiry/${encodeURIComponent(inquiryId)}/escalate`,
        tokenKind: 'user',
        tokenPrefix: 'IAF',
        document: { comments, escalateInquiryReason },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/Devzone/post-order/post-order_v2_inquiry-inquiryid__get.html */
  server.registerTool(
    'ebay_get_inquiry',
    {
      description:
        'Gets one item-not-received inquiry with its history. Uses the Post-Order call getInquiry.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        inquiryId: string().min(1).describe(INQUIRY_ID_DESCRIPTION),
      }),
    },
    async function getInquiry({ inquiryId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${POST_ORDER_API_PATH}/inquiry/${encodeURIComponent(inquiryId)}`,
        tokenKind: 'user',
        tokenPrefix: 'IAF',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/Devzone/post-order/post-order_v2_inquiry-inquiryid_issue_refund__post.html */
  server.registerTool(
    'ebay_issue_inquiry_refund',
    {
      description:
        'Refunds the buyer in full for an item they did not receive. It spends money and cannot be undone; ask the seller first. Prefer ebay_process_order_inquiry_refund. Uses the Post-Order call issueInquiryRefund.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        inquiryId: string().min(1).describe(INQUIRY_ID_DESCRIPTION),
        comments: looseObject({}).optional().describe(TEXT_DESCRIPTION),
      }),
    },
    async function issueInquiryRefund({ inquiryId, comments }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${POST_ORDER_API_PATH}/inquiry/${encodeURIComponent(inquiryId)}/issue_refund`,
        tokenKind: 'user',
        tokenPrefix: 'IAF',
        document: { comments },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/Devzone/post-order/post-order_v2_inquiry-inquiryid_provide_shipment_info__post.html */
  server.registerTool(
    'ebay_provide_inquiry_shipment_info',
    {
      description:
        'Gives the buyer shipping and tracking details on an item-not-received inquiry; ask the seller first. Prefer ebay_provide_shipment_info_for_item_not_received_inquiry. Uses the Post-Order call provideInquiryShipmentInfo.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        inquiryId: string().min(1).describe(INQUIRY_ID_DESCRIPTION),
        shippingCarrierName: string()
          .optional()
          .describe(
            'The shipping carrier. Required unless proofOfShipmentUploaded.',
          ),
        trackingNumber: string()
          .optional()
          .describe(
            'The tracking number. Required unless proofOfShipmentUploaded.',
          ),
        shippingDate: looseObject({})
          .optional()
          .describe(
            'When it shipped, for example {"value":"2026-01-31T10:00:00.000Z"}. Required unless proofOfShipmentUploaded.',
          ),
        shippedWithTracking: boolean()
          .optional()
          .describe('True when the carrier tracks the package.'),
        proofOfShipmentUploaded: boolean()
          .optional()
          .describe('True when eBay already has the tracking details.'),
        sellerComments: looseObject({}).optional().describe(TEXT_DESCRIPTION),
      }),
    },
    async function provideInquiryShipmentInfo({ inquiryId, ...shipmentInfo }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${POST_ORDER_API_PATH}/inquiry/${encodeURIComponent(inquiryId)}/provide_shipment_info`,
        tokenKind: 'user',
        tokenPrefix: 'IAF',
        document: shipmentInfo,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/Devzone/post-order/post-order_v2_inquiry_search__get.html */
  server.registerTool(
    'ebay_search_inquiries',
    {
      description:
        'Searches item-not-received inquiries. Ones escalated to cases are not included. Uses the Post-Order call searchInquiries.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        orderId: string().optional().describe('Only inquiries on this order.'),
        itemId: string().optional().describe('Only inquiries on this listing.'),
        transactionId: string()
          .optional()
          .describe('Only this line item. Needs itemId too.'),
        inquiryStatus: choice([
          'PENDING',
          'OPEN',
          'WAITING_BUYER_RESPONSE',
          'WAITING_SELLER_RESPONSE',
          'CLOSED',
          'CS_CLOSED',
          'CLOSED_WITH_ESCALATION',
          'OTHER',
        ])
          .optional()
          .describe('Only inquiries in this state.'),
        inquiryCreationDateRangeFrom: string()
          .optional()
          .describe('Created at or after this ISO 8601 date and time.'),
        inquiryCreationDateRangeTo: string()
          .optional()
          .describe('Created at or before this ISO 8601 date and time.'),
        sort: choice(['Ascending', 'Descending'])
          .optional()
          .describe('The order by date. eBay uses Descending when left out.'),
        limit: int()
          .min(1)
          .max(200)
          .optional()
          .describe('Results per page, up to 200. eBay uses 25 when left out.'),
        offset: int().min(0).optional().describe('How many results to skip.'),
      }),
    },
    async function searchInquiries({
      orderId,
      itemId,
      transactionId,
      inquiryStatus,
      inquiryCreationDateRangeFrom,
      inquiryCreationDateRangeTo,
      sort,
      limit,
      offset,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${POST_ORDER_API_PATH}/inquiry/search`,
        tokenKind: 'user',
        tokenPrefix: 'IAF',
        query: {
          order_id: orderId,
          item_id: itemId,
          transaction_id: transactionId,
          inquiry_status: inquiryStatus,
          inquiry_creation_date_range_from: inquiryCreationDateRangeFrom,
          inquiry_creation_date_range_to: inquiryCreationDateRangeTo,
          sort,
          limit,
          offset,
        },
      });
      return createToolReply(ebayReply);
    },
  );
}
