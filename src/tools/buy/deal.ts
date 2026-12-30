import type { McpServer } from '@modelcontextprotocol/server';
import { object, string, int } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';
import { BUY_DEAL_SCOPE } from '../../ebay/sign-in/oauth-scopes.js';

const DEAL_API_PATH = '/buy/deal/v1';

export function registerBuyDealTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/buy/deal/resources/deal_item/methods/getDealItems */
  server.registerTool(
    'ebay_get_deal_items',
    {
      description: 'Returns a page of eBay deal items.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        categoryIds: string()
          .optional()
          .describe('The eBay category ID to search deals in.'),
        commissionable: string()
          .optional()
          .describe(
            'Filters the deals by whether the items are commissionable.',
          ),
        deliveryCountry: string()
          .optional()
          .describe(
            'Return only items that ship to this country, as a 2 letter ISO code.',
          ),
        limit: int()
          .min(1)
          .optional()
          .describe(
            'The maximum number of items, from the current result set, returned on a single page.',
          ),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'The number of items that will be skipped in the result set.',
          ),
      }),
    },
    async function getDealItems({
      categoryIds,
      commissionable,
      deliveryCountry,
      limit,
      offset,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${DEAL_API_PATH}/deal_item`,
        tokenKind: 'application',
        applicationScope: BUY_DEAL_SCOPE,
        query: {
          category_ids: categoryIds,
          commissionable,
          delivery_country: deliveryCountry,
          limit,
          offset,
        },
        takesBuyerLocation: true,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/deal/resources/event/methods/getEvent */
  server.registerTool(
    'ebay_get_event',
    {
      description: 'Returns the details of one eBay sales event.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        eventId: string()
          .min(1)
          .describe('The event ID, from ebay_get_events.'),
      }),
    },
    async function getEvent({ eventId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${DEAL_API_PATH}/event/${encodeURIComponent(eventId)}`,
        tokenKind: 'application',
        applicationScope: BUY_DEAL_SCOPE,
        takesBuyerLocation: true,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/deal/resources/event/methods/getEvents */
  server.registerTool(
    'ebay_get_events',
    {
      description:
        'Lists all eBay sales events of the marketplace, page by page.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        limit: int()
          .min(1)
          .optional()
          .describe(
            'The maximum number of items, from the current result set, returned on a single page.',
          ),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'The number of items that will be skipped in the result set.',
          ),
      }),
    },
    async function getEvents({ limit, offset }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${DEAL_API_PATH}/event`,
        tokenKind: 'application',
        applicationScope: BUY_DEAL_SCOPE,
        query: { limit, offset },
        takesBuyerLocation: true,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/deal/resources/event_item/methods/getEventItems */
  server.registerTool(
    'ebay_get_event_items',
    {
      description: 'Returns a page of the items in eBay sales events.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        categoryIds: string()
          .optional()
          .describe('The eBay category IDs to search in.'),
        deliveryCountry: string()
          .optional()
          .describe(
            'Return only items that ship to this country, as a 2 letter ISO code.',
          ),
        eventIds: string()
          .min(1)
          .describe(
            'The event IDs whose items to return, from ebay_get_events.',
          ),
        limit: int()
          .min(1)
          .optional()
          .describe(
            'The maximum number of items, from the current result set, returned on a single page.',
          ),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'The number of items that will be skipped in the result set.',
          ),
      }),
    },
    async function getEventItems({
      categoryIds,
      deliveryCountry,
      eventIds,
      limit,
      offset,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${DEAL_API_PATH}/event_item`,
        tokenKind: 'application',
        applicationScope: BUY_DEAL_SCOPE,
        query: {
          category_ids: categoryIds,
          delivery_country: deliveryCountry,
          event_ids: eventIds,
          limit,
          offset,
        },
        takesBuyerLocation: true,
      });
      return createToolReply(ebayReply);
    },
  );
}
