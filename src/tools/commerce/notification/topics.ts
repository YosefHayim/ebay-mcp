import type { McpServer } from '@modelcontextprotocol/server';
import { object, string, int } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { NOTIFICATION_API_PATH } from './api-path.js';
import { continuationTokenField } from './continuation-token-field.js';

export function registerTopicTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/commerce/notification/resources/topic/methods/getTopic */
  server.registerTool(
    'ebay_get_topic',
    {
      description:
        'This method allows applications to retrieve details for the specified topic.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        topicId: string()
          .min(1)
          .describe(
            'The unique identifier of the notification topic for which the details are retrieved.',
          ),
      }),
    },
    async function getTopic({ topicId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${NOTIFICATION_API_PATH}/topic/${encodeURIComponent(topicId)}`,
        tokenKind: 'application',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/notification/resources/topic/methods/getTopics */
  server.registerTool(
    'ebay_get_topics',
    {
      description:
        'This method returns a paginated collection of all supported topics, along with the details for the topics.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        continuationToken: continuationTokenField,
        limit: int()
          .min(1)
          .max(100)
          .optional()
          .describe(
            'The maximum number of notification topics to return per page from the result set.',
          ),
      }),
    },
    async function getTopics({ continuationToken, limit }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${NOTIFICATION_API_PATH}/topic`,
        tokenKind: 'application',
        query: { continuation_token: continuationToken, limit },
      });
      return createToolReply(ebayReply);
    },
  );
}
