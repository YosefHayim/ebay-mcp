import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string, int } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';

const MESSAGE_API_PATH = '/commerce/message/v1';

export function registerCommerceMessageTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/commerce/message/resources/conversation/methods/bulkUpdateConversation */
  server.registerTool(
    'ebay_bulk_update_conversation',
    {
      description:
        'This method can be used to update the conversationStatus of up to 10 conversations.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        bulkUpdateConversationsRequest: looseObject({}).describe(
          'eBay BulkUpdateConversationsRequest. Required: conversations, each with conversationId, conversationType, conversationStatus. Such as {"conversations": [{"conversationId": "<conversation ID>", "conversationType": "FROM_MEMBERS", "conversationStatus": "ARCHIVE"}]}.',
        ),
      }),
    },
    async function bulkUpdateConversation({ bulkUpdateConversationsRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MESSAGE_API_PATH}/bulk_update_conversation`,
        tokenKind: 'user',
        document: bulkUpdateConversationsRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/message/resources/conversation/methods/getConversation */
  server.registerTool(
    'ebay_get_conversation',
    {
      description:
        'This method can be used to retrieve messages within a specific conversation.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        conversationId: string()
          .min(1)
          .describe(
            'This path parameters specifies the unique identifier of the conversation that is to be retrieved.',
          ),
        conversationType: string()
          .min(1)
          .describe(
            'This query parameter specifies the type of the conversation being retrieved.',
          ),
        limit: int()
          .min(1)
          .max(50)
          .optional()
          .describe(
            'The maximum number of entries that can be returned on each page of the paginated response.',
          ),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'The number of reports to skip in the result set before returning the first entry in the paginated response.',
          ),
      }),
    },
    async function getConversation({
      conversationId,
      conversationType,
      limit,
      offset,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MESSAGE_API_PATH}/conversation/${encodeURIComponent(conversationId)}`,
        tokenKind: 'user',
        query: { conversation_type: conversationType, limit, offset },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/message/resources/conversation/methods/getConversations */
  server.registerTool(
    'ebay_get_conversations',
    {
      description:
        'This method can be used to retrieve one or more conversations associated with a user.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        conversationStatus: string()
          .optional()
          .describe(
            'This query parameter specifies the status of the conversations being retrieved.',
          ),
        conversationType: string()
          .min(1)
          .describe(
            'This query parameter specifies the type of the conversations being retrieved.',
          ),
        endTime: string()
          .optional()
          .describe(
            'This query parameter specifies the end time (in ISO 8601 format) for which to stop retrieving conversations.',
          ),
        limit: int()
          .min(1)
          .max(50)
          .optional()
          .describe(
            'The maximum number of entries that can be returned on each page of the paginated response.',
          ),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'The number of reports to skip in the result set before returning the first entry in the paginated response.',
          ),
        otherPartyUsername: string()
          .optional()
          .describe(
            'This query parameter specifies the user name (login name) of an eBay user for which to retrieve conversations.',
          ),
        referenceId: string()
          .optional()
          .describe(
            'This query parameter specifies the unique identifier of the reference (specified by the corresponding reference_type value) associated with the conversation.',
          ),
        referenceType: string()
          .optional()
          .describe(
            'This query parameter specifies the type of reference associated with a conversation.',
          ),
        startTime: string()
          .optional()
          .describe(
            'This query parameter specifies the start time (in ISO 8601 format) for which to start retrieving conversations.',
          ),
      }),
    },
    async function getConversations({
      conversationStatus,
      conversationType,
      endTime,
      limit,
      offset,
      otherPartyUsername,
      referenceId,
      referenceType,
      startTime,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MESSAGE_API_PATH}/conversation`,
        tokenKind: 'user',
        query: {
          conversation_status: conversationStatus,
          conversation_type: conversationType,
          end_time: endTime,
          limit,
          offset,
          other_party_username: otherPartyUsername,
          reference_id: referenceId,
          reference_type: referenceType,
          start_time: startTime,
        },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/message/resources/conversation/methods/sendMessage */
  server.registerTool(
    'ebay_send_message',
    {
      description:
        'This method can be used to start a conversation with another user or send a message in an existing conversation with another user based on the information provided in the request.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        sendMessageRequest: looseObject({}).describe(
          'eBay SendMessageRequest. Required: messageText, plus conversationId (existing conversation) or otherPartyUsername (new one). Such as {"conversationId": "<conversation ID>", "messageText": "Your item shipped today."}.',
        ),
      }),
    },
    async function sendMessage({ sendMessageRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MESSAGE_API_PATH}/send_message`,
        tokenKind: 'user',
        document: sendMessageRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/message/resources/conversation/methods/updateConversation */
  server.registerTool(
    'ebay_update_conversation',
    {
      description:
        'This method can be used to update the conversationStatus or the read status of a specified conversation.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        updateConversationRequest: looseObject({}).describe(
          'eBay UpdateConversationRequest. Required: conversationId, conversationType. Change conversationStatus or read, not both. Such as {"conversationId": "<conversation ID>", "conversationType": "FROM_MEMBERS", "read": true}.',
        ),
      }),
    },
    async function updateConversation({ updateConversationRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MESSAGE_API_PATH}/update_conversation`,
        tokenKind: 'user',
        document: updateConversationRequest,
      });
      return createToolReply(ebayReply);
    },
  );
}
