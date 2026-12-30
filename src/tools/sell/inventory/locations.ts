import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string, int } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { INVENTORY_API_PATH } from './api-path.js';
import { limitField } from './limit-field.js';

export function registerLocationTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/location/methods/getInventoryLocation */
  server.registerTool(
    'ebay_get_inventory_location',
    {
      description: 'Returns the details of one inventory location.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        merchantLocationKey: string()
          .min(1)
          .describe(
            'The key of the location, from ebay_get_inventory_locations.',
          ),
      }),
    },
    async function getInventoryLocation({ merchantLocationKey }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${INVENTORY_API_PATH}/location/${encodeURIComponent(merchantLocationKey)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/location/methods/createInventoryLocation */
  server.registerTool(
    'ebay_create_inventory_location',
    {
      description: 'Use this call to create a new inventory location.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        merchantLocationKey: string()
          .min(1)
          .describe(
            'Your own ID for the new location, at most 36 characters. It cannot be changed later.',
          ),
        inventoryLocationFull: looseObject({}).describe(
          'eBay InventoryLocationFull. Required: location.address (for a warehouse: country with postalCode, or with city and stateOrProvince). Such as {"location": {"address": {"country": "US", "postalCode": "95125"}}, "locationTypes": ["WAREHOUSE"]}.',
        ),
      }),
    },
    async function createInventoryLocation({
      merchantLocationKey,
      inventoryLocationFull,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${INVENTORY_API_PATH}/location/${encodeURIComponent(merchantLocationKey)}`,
        tokenKind: 'user',
        document: inventoryLocationFull,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/location/methods/deleteInventoryLocation */
  server.registerTool(
    'ebay_delete_inventory_location',
    {
      description:
        'Deletes an inventory location, after which its offers cannot be modified. For fulfillment centers use ebay_disable_inventory_location instead.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        merchantLocationKey: string()
          .min(1)
          .describe(
            'The key of the location to delete, from ebay_get_inventory_locations.',
          ),
      }),
    },
    async function deleteInventoryLocation({ merchantLocationKey }) {
      const ebayReply = await client.sendRequest({
        method: 'DELETE',
        path: `${INVENTORY_API_PATH}/location/${encodeURIComponent(merchantLocationKey)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/location/methods/disableInventoryLocation */
  server.registerTool(
    'ebay_disable_inventory_location',
    {
      description:
        'Disables an inventory location. Active listings stay, but its offers cannot be modified and no inventory can be loaded to it.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        merchantLocationKey: string()
          .min(1)
          .describe(
            'The key of the location to disable, from ebay_get_inventory_locations.',
          ),
      }),
    },
    async function disableInventoryLocation({ merchantLocationKey }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${INVENTORY_API_PATH}/location/${encodeURIComponent(merchantLocationKey)}/disable`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/location/methods/enableInventoryLocation */
  server.registerTool(
    'ebay_enable_inventory_location',
    {
      description:
        'Enables a disabled inventory location on the live account, so inventory can be loaded to it again.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        merchantLocationKey: string()
          .min(1)
          .describe(
            'The key of the disabled location, from ebay_get_inventory_locations.',
          ),
      }),
    },
    async function enableInventoryLocation({ merchantLocationKey }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${INVENTORY_API_PATH}/location/${encodeURIComponent(merchantLocationKey)}/enable`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/location/methods/getInventoryLocations */
  server.registerTool(
    'ebay_get_inventory_locations',
    {
      description:
        'Returns all inventory locations of the seller with their details.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        limit: limitField,
        offset: int()
          .min(0)
          .optional()
          .describe(
            'Specifies the number of locations to skip in the result set before returning the first location in the paginated response.',
          ),
      }),
    },
    async function getInventoryLocations({ limit, offset }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${INVENTORY_API_PATH}/location`,
        tokenKind: 'user',
        query: { limit, offset },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/location/methods/updateInventoryLocation */
  server.registerTool(
    'ebay_update_inventory_location',
    {
      description:
        'Use this call to update location details for an existing inventory location.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        merchantLocationKey: string()
          .min(1)
          .describe(
            'The key of the location to update, from ebay_get_inventory_locations.',
          ),
        inventoryLocation: looseObject({}).describe(
          'eBay InventoryLocation. Text sent replaces the current text. Such as {"name": "Main warehouse"}.',
        ),
      }),
    },
    async function updateInventoryLocation({
      merchantLocationKey,
      inventoryLocation,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${INVENTORY_API_PATH}/location/${encodeURIComponent(merchantLocationKey)}/update_location_details`,
        tokenKind: 'user',
        document: inventoryLocation,
      });
      return createToolReply(ebayReply);
    },
  );
}
