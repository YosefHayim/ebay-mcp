import type { McpServer } from '@modelcontextprotocol/server';
import { object } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';

const IDENTITY_API_PATH = '/commerce/identity/v1';

export function registerCommerceIdentityTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/commerce/identity/resources/user/methods/getUser */
  server.registerTool(
    'ebay_get_user',
    {
      description:
        "Returns the signed-in user's account profile. The token's scopes decide which fields are included.",
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function getUser() {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${IDENTITY_API_PATH}/user/`,
        tokenKind: 'user',
        host: 'apiz',
      });
      return createToolReply(ebayReply);
    },
  );
}
