import type { McpServer } from '@modelcontextprotocol/server';
import { object, string } from 'zod';

import type { EbayClient } from '../ebay/ebay-client.js';
import { BUY_DEAL_SCOPE } from '../ebay/oauth-scopes.js';

const DEAL_API_PATH = '/buy/deal/v1';

export function registerBuyDealTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/buy/deal/resources/deal_item/methods/getDealItems */
  server.registerTool(
    'ebay_get_deal_items',
    {
      description: 'This method retrieves a paginated set of deal items.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        categoryIds: string()
          .optional()
          .describe(
            'This query parameter specifies the unique identifier of the eBay category for the search.',
          ),
        commissionable: string()
          .optional()
          .describe(
            'This query parameter allows the response to filter by commissionable items.',
          ),
        deliveryCountry: string()
          .optional()
          .describe(
            'This query parameter allows the response to only return items that can be shipped to the specified country (2-digit ISO code).',
          ),
        limit: string()
          .optional()
          .describe(
            'The maximum number of items, from the current result set, returned on a single page.',
          ),
        offset: string()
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/deal/resources/event/methods/getEvent */
  server.registerTool(
    'ebay_get_event',
    {
      description: 'This method retrieves the details for an eBay event.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        eventId: string()
          .min(1)
          .describe(
            'This path parameters specifies the unique identifier for the eBay event being retrieved.',
          ),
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/deal/resources/event/methods/getEvents */
  server.registerTool(
    'ebay_get_events',
    {
      description:
        'This method returns paginated results containing all eBay events for the specified marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        limit: string()
          .optional()
          .describe(
            'The maximum number of items, from the current result set, returned on a single page.',
          ),
        offset: string()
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/deal/resources/event_item/methods/getEventItems */
  server.registerTool(
    'ebay_get_event_items',
    {
      description: 'This method returns a paginated set of event items.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        categoryIds: string()
          .optional()
          .describe(
            'This query parameter specifies the unique identifiers of the eBay categories for the search.',
          ),
        deliveryCountry: string()
          .optional()
          .describe(
            'This query parameter allows the response to only return items that can be shipped to the specified country (2-digit ISO code).',
          ),
        eventIds: string()
          .min(1)
          .describe(
            'This query parameter specifies the unique identifiers for the eBay event items being retrieved.',
          ),
        limit: string()
          .optional()
          .describe(
            'The maximum number of items, from the current result set, returned on a single page.',
          ),
        offset: string()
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}
