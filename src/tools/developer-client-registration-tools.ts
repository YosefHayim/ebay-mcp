import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object } from 'zod';

import type { EbayClient } from '../ebay/ebay-client.js';

const CLIENT_REGISTRATION_API_PATH = '/developer/registration/v1';

export function registerDeveloperClientRegistrationTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/developer/client-registration/resources/register/methods/registerClient */
  server.registerTool(
    'ebay_register_client',
    {
      description:
        'This call registers a new third party financial application with eBay.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        clientSettings: looseObject({}).describe('eBay ClientSettings.'),
      }),
    },
    async function registerClient({ clientSettings }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${CLIENT_REGISTRATION_API_PATH}/client/register`,
        tokenKind: 'application',
        host: 'tppz',
        document: clientSettings,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}
