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
        'Changes the status of up to 10 conversations in your live inbox, such as archiving or deleting them.',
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
      description: 'Returns the messages of one conversation.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        conversationId: string()
          .min(1)
          .describe('The conversation ID, from ebay_get_conversations.'),
        conversationType: string()
          .min(1)
          .describe("The conversation's type: FROM_MEMBERS or FROM_EBAY."),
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
        'Lists your message conversations with members or from eBay.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        conversationStatus: string()
          .optional()
          .describe(
            'Only this status: ACTIVE, ARCHIVE, DELETE, READ or UNREAD.',
          ),
        conversationType: string()
          .min(1)
          .describe('Required: FROM_MEMBERS or FROM_EBAY.'),
        endTime: string()
          .optional()
          .describe(
            'Only messages sent before this time, such as 2024-11-06T10:00:00.000Z. Only for FROM_MEMBERS.',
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
          .describe('Only conversations with this eBay username.'),
        referenceId: string()
          .optional()
          .describe(
            'The item ID of the listing the conversations are about. Also send referenceType.',
          ),
        referenceType: string()
          .optional()
          .describe('What referenceId refers to. Only LISTING is supported.'),
        startTime: string()
          .optional()
          .describe(
            'Only messages sent after this time, such as 2024-11-06T10:00:00.000Z. Only for FROM_MEMBERS.',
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
        'Sends a real message to another eBay user, in a new or existing conversation.',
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
        "Changes one conversation's status (ACTIVE, ARCHIVE, DELETE) or its read state.",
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
