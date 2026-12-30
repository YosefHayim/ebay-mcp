import type { McpServer } from '@modelcontextprotocol/server';
import { object, enum as choice } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';
import { KEY_MANAGEMENT_API_PATH } from './key-management.js';

export function registerDeveloperSigningKeyTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/developer/key-management/resources/signing_key/methods/createSigningKey */
  // The reply holds a private key, so this tool loads only when EBAY_MCP_TOOLS names its family.
  server.registerTool(
    'ebay_create_signing_key',
    {
      description:
        'Creates the key pair that signs calls eBay wants signed, such as refunds for EU and UK sellers. The reply holds the private key, which eBay shows only this once: ask the user first, and never repeat it anywhere except where they save it.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        signingKeyCipher: choice(['ED25519', 'RSA']).describe(
          'The kind of key. eBay recommends ED25519.',
        ),
      }),
    },
    async function createSigningKey({ signingKeyCipher }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${KEY_MANAGEMENT_API_PATH}/signing_key`,
        tokenKind: 'application',
        host: 'apiz',
        document: { signingKeyCipher },
      });
      return createToolReply(ebayReply);
    },
  );
}
