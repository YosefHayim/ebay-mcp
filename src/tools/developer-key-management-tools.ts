import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';

import type { EbayClient } from '../ebay/ebay-client.js';

const KEY_MANAGEMENT_API_PATH = '/developer/key_management/v1';

export function registerDeveloperKeyManagementTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/developer/key-management/resources/signing_key/methods/getSigningKeys */
  server.registerTool(
    'ebay_get_signing_keys',
    {
      description:
        'This method returns the Public Key, Public Key as JWE, and metadata for all keypairs associated with the application key making the call.',
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function getSigningKeys() {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${KEY_MANAGEMENT_API_PATH}/signing_key`,
        tokenKind: 'application',
        host: 'apiz',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/developer/key-management/resources/signing_key/methods/createSigningKey */
  server.registerTool(
    'ebay_create_signing_key',
    {
      description:
        'This method creates keypairs using one of the following ciphers: ED25519 (Edwards Curve) RSA Following a successful completion, the following keys are returned: Private Key Public Key Public Key as JWE Once keypairs are…',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        createSigningKeyRequest: looseObject({})
          .optional()
          .describe('eBay CreateSigningKeyRequest.'),
      }),
    },
    async function createSigningKey({ createSigningKeyRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${KEY_MANAGEMENT_API_PATH}/signing_key`,
        tokenKind: 'application',
        host: 'apiz',
        document: createSigningKeyRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/developer/key-management/resources/signing_key/methods/getSigningKey */
  server.registerTool(
    'ebay_get_signing_key',
    {
      description:
        'This method returns the Public Key, Public Key as JWE, and metadata for a specified signingKeyId associated with the application key making the call.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        signingKeyId: string()
          .min(1)
          .describe(
            'The system-generated eBay ID of the keypairs being requested.',
          ),
      }),
    },
    async function getSigningKey({ signingKeyId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${KEY_MANAGEMENT_API_PATH}/signing_key/${encodeURIComponent(signingKeyId)}`,
        tokenKind: 'application',
        host: 'apiz',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}
