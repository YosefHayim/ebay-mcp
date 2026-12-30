import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string, int } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';

const FEEDBACK_API_PATH = '/commerce/feedback/v1';

function registerAwaitingFeedbackTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/commerce/feedback/resources/awaiting_feedback/methods/getItemsAwaitingFeedback */
  server.registerTool(
    'ebay_get_items_awaiting_feedback',
    {
      description:
        'Lists order line items still waiting for your feedback, from your sales and your purchases.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: string()
          .optional()
          .describe(
            'By listing: listingId. By other party: receiverName. By your role: userRole (BUYER or SELLER; both if left out). Join with commas: listingId:123,receiverName:user,userRole:BUYER',
          ),
        limit: int()
          .min(1)
          .max(200)
          .optional()
          .describe('Line items per page, 25 to 200. Default 25.'),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'Use this parameter to specify the number of items to skip in the result set.',
          ),
        sort: string()
          .optional()
          .describe(
            'END_TIME_ASC (oldest first) or END_TIME_DESC (newest first, the default).',
          ),
      }),
    },
    async function getItemsAwaitingFeedback({ filter, limit, offset, sort }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FEEDBACK_API_PATH}/awaiting_feedback`,
        tokenKind: 'user',
        query: { filter, limit, offset, sort },
      });
      return createToolReply(ebayReply);
    },
  );
}

function registerFeedbackTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/commerce/feedback/resources/feedback/methods/getFeedback */
  server.registerTool(
    'ebay_get_feedback',
    {
      description:
        'Returns feedback a user received or sent, with comment text and type.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        feedbackId: string()
          .optional()
          .describe(
            'Use this field to only return a specific feedback record by its feedback ID.',
          ),
        feedbackType: string()
          .min(1)
          .describe(
            'Use this field to specify the type of feedback records to return.',
          ),
        filter: string()
          .optional()
          .describe(
            'commentType:POSITIVE, NEUTRAL or NEGATIVE; filterImage:true (only with images); topics by subject, such as topics:shipping (also service, packaging, description, refund, quality, price, condition).',
          ),
        limit: int()
          .min(1)
          .max(200)
          .optional()
          .describe(
            'Use this parameter to set the maximum number of items to return per page of data.',
          ),
        listingId: string()
          .optional()
          .describe(
            'Use this field to limit feedback entries to those associated with a specified listing.',
          ),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'Use this field to specify the number of line items to skip in the result set.',
          ),
        orderLineItemId: string()
          .optional()
          .describe(
            'Use this field to retrieve specific feedback entries related to an order line item ID.',
          ),
        sort: string()
          .optional()
          .describe('RELEVANCE (default) or TIME (newest first).'),
        transactionId: string()
          .optional()
          .describe(
            'Use this field to limit feedback entries to those associated with the specified transaction ID.',
          ),
        userId: string()
          .min(1)
          .describe(
            'Use this field to specify the unique identifier user ID (eBay username of the user) of the account for which feedback is being retrieved.',
          ),
      }),
    },
    async function getFeedback({
      feedbackId,
      feedbackType,
      filter,
      limit,
      listingId,
      offset,
      orderLineItemId,
      sort,
      transactionId,
      userId,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FEEDBACK_API_PATH}/feedback`,
        tokenKind: 'user',
        query: {
          feedback_id: feedbackId,
          feedback_type: feedbackType,
          filter,
          limit,
          listing_id: listingId,
          offset,
          order_line_item_id: orderLineItemId,
          sort,
          transaction_id: transactionId,
          user_id: userId,
        },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/feedback/resources/feedback/methods/leaveFeedback */
  server.registerTool(
    'ebay_leave_feedback',
    {
      description:
        'Posts feedback on your live account to the other party of one order line item.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        leaveFeedbackRequest: looseObject({}).describe(
          'eBay LeaveFeedbackRequest, such as {"orderLineItemId": "<order line item ID>", "commentType": "POSITIVE", "commentText": "Fast payment, great buyer."}. Sellers can only leave POSITIVE.',
        ),
      }),
    },
    async function leaveFeedback({ leaveFeedbackRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${FEEDBACK_API_PATH}/feedback`,
        tokenKind: 'user',
        document: leaveFeedbackRequest,
      });
      return createToolReply(ebayReply);
    },
  );
}

function registerFeedbackRatingSummaryTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/commerce/feedback/resources/feedback_rating_summary/methods/getFeedbackRatingSummary */
  server.registerTool(
    'ebay_get_feedback_rating_summary',
    {
      description:
        "Returns a user's feedback ratings as buyer and seller: averages, counts and positive percentage.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: string()
          .min(1)
          .describe(
            'Required ratingType: OVERALL_EXPERIENCE, OVERALL_EXPERIENCE_COMMENT, ON_TIME_DELIVERY, ITEM_RATING, DSR_ITEM_AS_DESCRIBED, DSR_COMMUNICATION, DSR_SHIPPING_CHARGES or DSR_SHIPPING_TIME. Optional excludeRepeatFeedback:true. Example: ratingType:OVERALL_EXPERIENCE,excludeRepeatFeedback:true',
          ),
        userId: string()
          .min(1)
          .describe(
            'Use this parameter to specify the unique identifier (the eBay username associated with the account) for the eBay user whose feedback summary is being retrieved.',
          ),
      }),
    },
    async function getFeedbackRatingSummary({ filter, userId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FEEDBACK_API_PATH}/feedback_rating_summary`,
        tokenKind: 'user',
        query: { filter, user_id: userId },
      });
      return createToolReply(ebayReply);
    },
  );
}

function registerRespondToFeedbackTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/commerce/feedback/resources/respond_to_feedback/methods/respondToFeedback */
  server.registerTool(
    'ebay_respond_to_feedback',
    {
      description:
        'Responds on your live account to feedback the other party left on an order line item.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        respondToFeedbackRequest: looseObject({}).describe(
          'eBay RespondToFeedbackRequest, such as {"feedbackId": "<feedback ID>", "recipientUserId": "<username>", "responseType": "REPLY", "responseText": "Thank you!"}.',
        ),
      }),
    },
    async function respondToFeedback({ respondToFeedbackRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${FEEDBACK_API_PATH}/respond_to_feedback`,
        tokenKind: 'user',
        document: respondToFeedbackRequest,
      });
      return createToolReply(ebayReply);
    },
  );
}

export function registerCommerceFeedbackTools(
  server: McpServer,
  client: EbayClient,
): void {
  registerAwaitingFeedbackTools(server, client);
  registerFeedbackTools(server, client);
  registerFeedbackRatingSummaryTools(server, client);
  registerRespondToFeedbackTools(server, client);
}
