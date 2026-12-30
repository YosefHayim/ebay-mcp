import type { McpServer } from '@modelcontextprotocol/server';
import { object } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { ACCOUNT_API_PATH } from './api-path.js';

export function registerSellerSubscriptionTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/account/resources/subscription/methods/getSubscription */
  server.registerTool(
    'ebay_account_get_subscription',
    {
      description:
        "Returns the seller account's subscriptions, with their types and levels.",
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function getSubscription() {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ACCOUNT_API_PATH}/subscription`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );
}
