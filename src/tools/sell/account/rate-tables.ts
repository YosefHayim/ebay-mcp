import type { McpServer } from '@modelcontextprotocol/server';
import { object, string } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { ACCOUNT_API_PATH } from './api-path.js';

export function registerRateTableTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/account/resources/rate_table/methods/getRateTables */
  server.registerTool(
    'ebay_get_rate_tables',
    {
      description:
        "Returns the seller's shipping rate tables and their rateTableId values. Supports US, CA, GB, DE, AU, FR, IT and ES.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        countryCode: string()
          .optional()
          .describe(
            'Two-letter country code, such as US. Leave out to get the rate tables of all marketplaces.',
          ),
      }),
    },
    async function getRateTables({ countryCode }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ACCOUNT_API_PATH}/rate_table`,
        tokenKind: 'user',
        query: { country_code: countryCode },
      });
      return createToolReply(ebayReply);
    },
  );
}
