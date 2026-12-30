import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';

export function registerDeveloperClientRegistrationTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/developer/client-registration/overview.html */
  // The reply holds a client secret, so this tool loads only when EBAY_MCP_TOOLS names its family.
  server.registerTool(
    'ebay_register_client',
    {
      description:
        'Registers a new app for a regulated financial provider (open banking) that has an eIDAS certificate. It is not for sellers or for developers who already have an eBay developer account. The reply holds the client secret: ask the user first, and never repeat it anywhere except where they save it.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        clientSettings: looseObject({}).describe(
          "The app's ClientSettings object: redirect_uris (required), client_name, contacts, policy_uri, software_id and software_statement.",
        ),
        certificatePath: string()
          .min(1)
          .describe(
            'Path of the eIDAS certificate file on this computer. Never paste the certificate itself.',
          ),
        privateKeyPath: string()
          .min(1)
          .describe(
            "Path of the certificate's private key file on this computer. Never paste the key itself.",
          ),
      }),
    },
    async function registerClient({
      clientSettings,
      certificatePath,
      privateKeyPath,
    }) {
      const ebayReply = await client.registerThirdPartyClient({
        clientSettings,
        certificatePath,
        privateKeyPath,
      });
      return createToolReply(ebayReply);
    },
  );
}
