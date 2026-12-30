import type { McpServer } from '@modelcontextprotocol/server';
import { object, string } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { NOTIFICATION_API_PATH } from './api-path.js';

export function registerPublicKeyTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/commerce/notification/resources/public_key/methods/getPublicKey */
  server.registerTool(
    'ebay_get_public_key',
    {
      description:
        "Returns the public key that verifies an eBay notification's signature. Cache it, for about one hour.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        publicKeyId: string()
          .min(1)
          .describe(
            'The unique key ID that is used to retrieve the public key.',
          ),
      }),
    },
    async function getPublicKey({ publicKeyId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${NOTIFICATION_API_PATH}/public_key/${encodeURIComponent(publicKeyId)}`,
        tokenKind: 'application',
      });
      return createToolReply(ebayReply);
    },
  );
}
