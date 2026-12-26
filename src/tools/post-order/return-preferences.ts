import type { McpServer } from '@modelcontextprotocol/server';
import { boolean, object } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';
import { POST_ORDER_API_PATH } from './api-path.js';

export function registerPostOrderReturnPreferenceTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/Devzone/post-order/post-order_v2_return_preference__get.html */
  server.registerTool(
    'ebay_get_return_preferences',
    {
      description:
        "Gets the seller's return preferences, such as whether an RMA number is required. Uses the Post-Order call getReturnPreferences.",
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function getReturnPreferences() {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${POST_ORDER_API_PATH}/return/preference`,
        tokenKind: 'user',
        tokenPrefix: 'IAF',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/Devzone/post-order/post-order_v2_return_preference__post.html */
  server.registerTool(
    'ebay_set_return_preferences',
    {
      description:
        'Changes whether buyers must give a Return Merchandise Authorization (RMA) number when returning an item. Uses the Post-Order call setReturnPreferences.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        rmaRequired: boolean().describe('True to require an RMA number.'),
      }),
    },
    async function setReturnPreferences({ rmaRequired }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${POST_ORDER_API_PATH}/return/preference`,
        tokenKind: 'user',
        tokenPrefix: 'IAF',
        document: { rmaRequired },
      });
      return createToolReply(ebayReply);
    },
  );
}
