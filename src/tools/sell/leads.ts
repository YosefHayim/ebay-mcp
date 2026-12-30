import type { McpServer } from '@modelcontextprotocol/server';
import { enum as choice, object, string } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { SELL_LEADS_SCOPE } from '../../ebay/sign-in/oauth-scopes.js';
import { createToolReply } from '../tool-reply.js';

const LEADS_API_PATH = '/sell/leads/v1';

const leadFilterFields = {
  startTime: string()
    .optional()
    .describe('Only leads from this time on, such as 2026-12-01T00:00:00Z.'),
  endTime: string()
    .optional()
    .describe('Only leads up to this time, such as 2026-12-31T23:59:59Z.'),
  includeMessages: choice(['true', 'false'])
    .optional()
    .describe("Whether to return the buyers' messages too."),
  status: choice(['Answered', 'Unanswered'])
    .optional()
    .describe('Only leads whose question was answered, or was not.'),
};

export function registerSellLeadsTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/develop/api/sell/leads_api#sell-leads_api-getallclassifiedleads */
  server.registerTool(
    'ebay_get_all_classified_leads',
    {
      description:
        "Returns buyers who asked about any of the seller's active classified ads, with their contact details. Limited Release: the app needs the sell.leads scope, which eBay grants only after approval.",
      annotations: { readOnlyHint: true },
      inputSchema: object(leadFilterFields),
    },
    async function getAllClassifiedLeads(leadFilters) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${LEADS_API_PATH}/classified_lead`,
        tokenKind: 'application',
        applicationScope: SELL_LEADS_SCOPE,
        query: leadFilters,
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/leads_api#sell-leads_api-getclassifiedleadsbyitemid */
  server.registerTool(
    'ebay_get_classified_leads_by_item_id',
    {
      description:
        'Returns buyers who asked about one classified ad, with their contact details. Limited Release: the app needs the sell.leads scope, which eBay grants only after approval.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        itemId: string()
          .min(1)
          .describe('The listing ID of the classified ad.'),
        ...leadFilterFields,
      }),
    },
    async function getClassifiedLeadsByItemId({ itemId, ...leadFilters }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${LEADS_API_PATH}/classified_lead/${encodeURIComponent(itemId)}`,
        tokenKind: 'application',
        applicationScope: SELL_LEADS_SCOPE,
        query: leadFilters,
      });

      return createToolReply(ebayReply);
    },
  );
}
