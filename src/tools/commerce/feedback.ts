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
        "This method retrieves line items awaiting feedback from the user's order partner.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: string()
          .optional()
          .describe(
            'Use this parameter to limit the response based on the specified filter parameters.',
          ),
        limit: int()
          .min(1)
          .max(200)
          .optional()
          .describe(
            'This parameter sets the maximum number of line items to return per page of data.',
          ),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'Use this parameter to specify the number of items to skip in the result set.',
          ),
        sort: string()
          .optional()
          .describe(
            'Use this parameter to configure the order of the returned listings.',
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
        'This method enables users to retrieve feedback for any specified user ID and feedback type (sent or received).',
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
            'Use this parameter to limit the response based on the specified filter parameters as follows: commentType: Return only feedback with the set type of comments.',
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
          .describe(
            'Use this parameter to configure the order of the returned items.',
          ),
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
        "This method creates and submits feedback to the user's order partner for a line item in the order.",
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
        'This method provides a detailed overview of feedback ratings associated with a user in the eBay marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: string()
          .min(1)
          .describe(
            'Use this parameter to limit the response based on specified filter values: ratingType: Specifies the type of rating being summarized and returned (Required).',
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
        'This method allows users to respond to feedback provided by the order partner for a specific line item in an order.',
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
