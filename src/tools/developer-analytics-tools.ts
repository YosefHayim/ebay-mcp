import type { McpServer } from '@modelcontextprotocol/server';
import { object, string } from 'zod';

import type { EbayClient } from '../ebay/ebay-client.js';

const ANALYTICS_API_PATH = '/developer/analytics/v1_beta';

function registerRateLimitTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/developer/analytics/resources/rate_limit/methods/getRateLimits */
  server.registerTool(
    'ebay_get_rate_limits',
    {
      description:
        'This method retrieves the call limit and utilization data for an application.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        apiContext: string()
          .optional()
          .describe(
            'This optional query parameter filters the result to include only the specified API context.',
          ),
        apiName: string()
          .optional()
          .describe(
            'This optional query parameter filters the result to include only the APIs specified.',
          ),
      }),
    },
    async function getRateLimits({ apiContext, apiName }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ANALYTICS_API_PATH}/rate_limit/`,
        tokenKind: 'application',
        query: { api_context: apiContext, api_name: apiName },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerUserRateLimitTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/developer/analytics/resources/user_rate_limit/methods/getUserRateLimits */
  server.registerTool(
    'ebay_get_user_rate_limits',
    {
      description:
        'This method retrieves the call limit and utilization data for an application user.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        apiContext: string()
          .optional()
          .describe(
            'This optional query parameter filters the result to include only the specified API context.',
          ),
        apiName: string()
          .optional()
          .describe(
            'This optional query parameter filters the result to include only the APIs specified.',
          ),
      }),
    },
    async function getUserRateLimits({ apiContext, apiName }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ANALYTICS_API_PATH}/user_rate_limit/`,
        tokenKind: 'user',
        query: { api_context: apiContext, api_name: apiName },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

export function registerDeveloperAnalyticsTools(
  server: McpServer,
  client: EbayClient,
): void {
  registerRateLimitTools(server, client);
  registerUserRateLimitTools(server, client);
}
