import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { INVENTORY_API_PATH } from './api-path.js';

export function registerInventoryItemGroupTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/inventory_item_group/methods/getInventoryItemGroup */
  server.registerTool(
    'ebay_get_inventory_item_group',
    {
      description:
        'Returns one inventory item group, the set of SKUs behind a multiple-variation listing.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        inventoryItemGroupKey: string()
          .min(1)
          .describe('The key of the inventory item group to return.'),
      }),
    },
    async function getInventoryItemGroup({ inventoryItemGroupKey }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${INVENTORY_API_PATH}/inventory_item_group/${encodeURIComponent(inventoryItemGroupKey)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/inventory_item_group/methods/createOrReplaceInventoryItemGroup */
  server.registerTool(
    'ebay_create_or_replace_inventory_item_group',
    {
      description:
        'Creates an inventory item group, or replaces it whole, on the live account. It groups SKUs into one multiple-variation listing.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        inventoryItemGroupKey: string()
          .min(1)
          .describe(
            'Your key for the group. A new key creates a group, an existing key replaces that group.',
          ),
        inventoryItemGroup: looseObject({}).describe(
          'eBay InventoryItemGroup. Required: variantSKUs. Publishing also needs title, description and variesBy.specifications. An update replaces the whole group. Such as {"title": "T-shirt", "variantSKUs": ["TEE-S", "TEE-M"], "variesBy": {"specifications": [{"name": "Size", "values": ["S", "M"]}]}}.',
        ),
      }),
    },
    async function createOrReplaceInventoryItemGroup({
      inventoryItemGroupKey,
      inventoryItemGroup,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'PUT',
        path: `${INVENTORY_API_PATH}/inventory_item_group/${encodeURIComponent(inventoryItemGroupKey)}`,
        tokenKind: 'user',
        document: inventoryItemGroup,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/inventory_item_group/methods/deleteInventoryItemGroup */
  server.registerTool(
    'ebay_delete_inventory_item_group',
    {
      description: 'Deletes an inventory item group from the live account.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        inventoryItemGroupKey: string()
          .min(1)
          .describe('The key of the inventory item group to delete.'),
      }),
    },
    async function deleteInventoryItemGroup({ inventoryItemGroupKey }) {
      const ebayReply = await client.sendRequest({
        method: 'DELETE',
        path: `${INVENTORY_API_PATH}/inventory_item_group/${encodeURIComponent(inventoryItemGroupKey)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );
}
