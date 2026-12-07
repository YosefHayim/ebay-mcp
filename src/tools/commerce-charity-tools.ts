import type { McpServer } from '@modelcontextprotocol/server';
import { object, string } from 'zod';

import type { EbayClient } from '../ebay/ebay-client.js';

const CHARITY_API_PATH = '/commerce/charity/v1';

export function registerCommerceCharityTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/commerce/charity/resources/charity_org/methods/getCharityOrg */
  server.registerTool(
    'ebay_get_charity_org',
    {
      description:
        'This call is used to retrieve detailed information about supported charitable organizations.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        charityOrgId: string()
          .min(1)
          .describe('The unique ID of the charitable organization.'),
      }),
    },
    async function getCharityOrg({ charityOrgId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${CHARITY_API_PATH}/charity_org/${encodeURIComponent(charityOrgId)}`,
        tokenKind: 'application',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/charity/resources/charity_org/methods/getCharityOrgs */
  server.registerTool(
    'ebay_get_charity_orgs',
    {
      description:
        'This call is used to search for supported charitable organizations.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        limit: string()
          .optional()
          .describe(
            'The number of items, from the result set, returned in a single page.',
          ),
        offset: string()
          .optional()
          .describe(
            'The number of items that will be skipped in the result set. This is used with the limit field to control the pagination of the output.',
          ),
        q: string()
          .optional()
          .describe(
            'A query string that matches the keywords in name, mission statement, or description.',
          ),
        registrationIds: string()
          .optional()
          .describe(
            'A comma-separated list of charitable organization registration IDs.',
          ),
      }),
    },
    async function getCharityOrgs({ limit, offset, q, registrationIds }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${CHARITY_API_PATH}/charity_org`,
        tokenKind: 'application',
        query: { limit, offset, q, registration_ids: registrationIds },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}
