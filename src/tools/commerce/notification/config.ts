import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { NOTIFICATION_API_PATH } from './api-path.js';

export function registerConfigTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/commerce/notification/resources/config/methods/getConfig */
  server.registerTool(
    'ebay_get_config',
    {
      description:
        "Returns your application's notification configuration, such as the alert email.",
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function getConfig() {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${NOTIFICATION_API_PATH}/config`,
        tokenKind: 'application',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/notification/resources/config/methods/updateConfig */
  server.registerTool(
    'ebay_update_config',
    {
      description:
        "Creates or changes your application's notification configuration, which sets up alerts.",
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        config: looseObject({}).describe(
          'eBay Config, such as {"alertEmail": "alerts@example.com"}.',
        ),
      }),
    },
    async function updateConfig({ config }) {
      const ebayReply = await client.sendRequest({
        method: 'PUT',
        path: `${NOTIFICATION_API_PATH}/config`,
        tokenKind: 'application',
        document: config,
      });
      return createToolReply(ebayReply);
    },
  );
}
