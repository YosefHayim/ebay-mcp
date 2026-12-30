import type { McpServer } from '@modelcontextprotocol/server';
import { object, string } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';

const ANALYTICS_API_PATH = '/developer/analytics/v1_beta';

function registerRateLimitTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/developer/analytics/resources/rate_limit/methods/getRateLimits */
  server.registerTool(
    'ebay_get_rate_limits',
    {
      description:
        "Returns your application's call limits for eBay REST and Trading APIs: quota, calls made, calls left and reset time.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        apiContext: string()
          .optional()
          .describe(
            'Only limits for this API family: buy, sell, commerce, developer or tradingapi. Leave out for all.',
          ),
        apiName: string()
          .optional()
          .describe(
            'Only limits for this API, such as browse, inventory, taxonomy or tradingapi. Leave out for all.',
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
      return createToolReply(ebayReply);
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
        "Returns the signed-in user's call limits, for APIs that limit calls per user: quota, calls made, calls left and reset time.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        apiContext: string()
          .optional()
          .describe(
            'Only per-user limits for this API family: buy, sell, commerce, developer or tradingapi. Leave out for all.',
          ),
        apiName: string()
          .optional()
          .describe(
            'Only per-user limits for this API, such as browse, inventory, taxonomy or tradingapi. Leave out for all.',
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
      return createToolReply(ebayReply);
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
