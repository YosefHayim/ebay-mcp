import type { McpServer } from '@modelcontextprotocol/server';
import { object } from 'zod';

import type { EbayClient } from '../ebay/ebay-client.js';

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
        'This method retrieves the account profile information for an authenticated user, which requires a User access token.',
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}
