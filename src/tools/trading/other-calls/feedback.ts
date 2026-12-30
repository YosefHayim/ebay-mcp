import type { McpServer } from '@modelcontextprotocol/server';
import { array, enum as choice, looseObject, object, string, int } from 'zod';

import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { pageNumberField } from '../page-number.js';

const entriesPerPageField = int()
  .min(1)
  .max(200)
  .default(25)
  .describe('How many entries one page holds, up to 200.');

const orderLineItemIdField = string()
  .optional()
  .describe('The order line item, used instead of itemId and transactionId.');

const transactionIdField = string()
  .optional()
  .describe('The transaction ID of the order line item.');

export function registerTradingFeedbackTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetFeedback.html */
  server.registerTool(
    'ebay_trading_get_feedback',
    {
      description:
        'Lists feedback records of a user, yours when userId is left out. Prefer ebay_get_feedback. Uses the Trading call GetFeedback.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        userId: string().optional().describe('The eBay user ID.'),
        feedbackId: string()
          .optional()
          .describe('Only this record. eBay then ignores the other filters.'),
        itemId: string().optional().describe('Only feedback on this item ID.'),
        transactionId: transactionIdField,
        orderLineItemId: orderLineItemIdField,
        commentTypes: array(choice(['Positive', 'Neutral', 'Negative']))
          .max(2)
          .optional()
          .describe('Only these ratings, up to 2.'),
        feedbackType: choice([
          'FeedbackReceivedAsSeller',
          'FeedbackReceivedAsBuyer',
          'FeedbackReceived',
          'FeedbackLeft',
        ])
          .optional()
          .describe('Which side of the feedback to return.'),
        pageNumber: pageNumberField,
        entriesPerPage: entriesPerPageField,
      }),
    },
    async function getTradingFeedback({
      userId,
      feedbackId,
      itemId,
      transactionId,
      orderLineItemId,
      commentTypes,
      feedbackType,
      pageNumber,
      entriesPerPage,
    }) {
      const tradingReply = await client.sendTradingCall('GetFeedback', {
        DetailLevel: 'ReturnAll',
        UserID: userId,
        FeedbackID: feedbackId,
        ItemID: itemId,
        TransactionID: transactionId,
        OrderLineItemID: orderLineItemId,
        CommentType: commentTypes,
        FeedbackType: feedbackType,
        Pagination: { EntriesPerPage: entriesPerPage, PageNumber: pageNumber },
      });
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetItemsAwaitingFeedback.html */
  server.registerTool(
    'ebay_trading_get_items_awaiting_feedback',
    {
      description:
        'Lists completed order line items that still need your feedback. Prefer ebay_get_items_awaiting_feedback. Uses the Trading call GetItemsAwaitingFeedback.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        sort: choice([
          'EndTime',
          'EndTimeDescending',
          'FeedbackLeft',
          'FeedbackLeftDescending',
          'FeedbackReceived',
          'FeedbackReceivedDescending',
          'Title',
          'TitleDescending',
          'UserID',
          'UserIDDescending',
        ])
          .optional()
          .describe(
            'The order of the items. eBay uses EndTimeDescending when left out.',
          ),
        pageNumber: pageNumberField,
        entriesPerPage: entriesPerPageField,
      }),
    },
    async function getTradingItemsAwaitingFeedback({
      sort,
      pageNumber,
      entriesPerPage,
    }) {
      const tradingReply = await client.sendTradingCall(
        'GetItemsAwaitingFeedback',
        {
          Sort: sort,
          Pagination: {
            EntriesPerPage: entriesPerPage,
            PageNumber: pageNumber,
          },
        },
      );
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/LeaveFeedback.html */
  server.registerTool(
    'ebay_trading_leave_feedback',
    {
      description:
        'Leaves public feedback for your order partner. It cannot be undone, so ask the seller first. Sellers can only leave Positive. Prefer ebay_leave_feedback. Uses the Trading call LeaveFeedback.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        commentType: choice(['Positive', 'Neutral', 'Negative']).describe(
          'The rating.',
        ),
        commentText: string().min(1).max(500).describe('The public comment.'),
        targetUser: string()
          .optional()
          .describe(
            'The eBay user ID the feedback is about. Needed unless orderLineItemId is given.',
          ),
        itemId: string()
          .optional()
          .describe('The item ID. Needed unless orderLineItemId is given.'),
        transactionId: transactionIdField,
        orderLineItemId: orderLineItemIdField,
        moreFields: looseObject({})
          .optional()
          .describe(
            'Other eBay fields for a buyer, such as SellerItemRatingDetailArray, ItemArrivedWithinEDDType, or ItemDeliveredWithinEDD.',
          ),
      }),
    },
    async function leaveTradingFeedback({
      commentType,
      commentText,
      targetUser,
      itemId,
      transactionId,
      orderLineItemId,
      moreFields,
    }) {
      const tradingReply = await client.sendTradingCall('LeaveFeedback', {
        ...moreFields,
        CommentType: commentType,
        CommentText: commentText,
        TargetUser: targetUser,
        ItemID: itemId,
        TransactionID: transactionId,
        OrderLineItemID: orderLineItemId,
      });
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/RespondToFeedback.html */
  server.registerTool(
    'ebay_trading_respond_to_feedback',
    {
      description:
        'Replies to feedback left for you, or follows up on feedback you left. The text is public and cannot be undone, so ask the seller first. Prefer ebay_respond_to_feedback. Uses the Trading call RespondToFeedback.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        targetUserId: string()
          .min(1)
          .describe('The eBay user ID of your partner.'),
        responseType: choice(['Reply', 'FollowUp']).describe(
          'Reply to their comment, or follow up on yours.',
        ),
        responseText: string().min(1).max(500).describe('The public text.'),
        feedbackId: string().optional().describe('The feedback record ID.'),
        itemId: string()
          .optional()
          .describe('The item ID, when feedbackId is not given.'),
        transactionId: transactionIdField,
        orderLineItemId: orderLineItemIdField,
      }),
    },
    async function respondToTradingFeedback({
      targetUserId,
      responseType,
      responseText,
      feedbackId,
      itemId,
      transactionId,
      orderLineItemId,
    }) {
      const tradingReply = await client.sendTradingCall('RespondToFeedback', {
        TargetUserID: targetUserId,
        ResponseType: responseType,
        ResponseText: responseText,
        FeedbackID: feedbackId,
        ItemID: itemId,
        TransactionID: transactionId,
        OrderLineItemID: orderLineItemId,
      });
      return createToolReply(tradingReply);
    },
  );
}
