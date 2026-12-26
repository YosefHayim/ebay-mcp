import type { McpServer } from '@modelcontextprotocol/server';
import { object, string } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { ACCOUNT_API_PATH } from './request-parts.js';

export function registerRateTableTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/account/resources/rate_table/methods/getRateTables */
  server.registerTool(
    'ebay_get_rate_tables',
    {
      description:
        "This method retrieves a seller's shipping rate tables for the country specified in the country_code query parameter.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        countryCode: string()
          .optional()
          .describe(
            'This query parameter specifies the two-letter ISO 3166 code of country for which you want shipping rate table information.',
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
