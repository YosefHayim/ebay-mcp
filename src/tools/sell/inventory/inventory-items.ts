import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string, int } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { INVENTORY_API_PATH } from './api-path.js';

export function registerInventoryItemTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/inventory_item/methods/bulkCreateOrReplaceInventoryItem */
  server.registerTool(
    'ebay_bulk_create_or_replace_inventory_item',
    {
      description:
        'Creates or replaces up to 25 inventory items on the live account. Each existing item sent is overwritten whole.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        bulkInventoryItem: looseObject({}).describe(
          'Up to 25 items, each with its sku and every field to keep. Such as {"requests": [{"sku": "SHOE-1", "locale": "en_US", "condition": "NEW", "availability": {"shipToLocationAvailability": {"quantity": 5}}}]}.',
        ),
      }),
    },
    async function bulkCreateOrReplaceInventoryItem({ bulkInventoryItem }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${INVENTORY_API_PATH}/bulk_create_or_replace_inventory_item`,
        tokenKind: 'user',
        document: bulkInventoryItem,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/inventory_item/methods/bulkGetInventoryItem */
  server.registerTool(
    'ebay_bulk_get_inventory_item',
    {
      description: 'Returns up to 25 inventory items by their SKUs.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        bulkGetInventoryItemRequest: looseObject({}).describe(
          'eBay BulkGetInventoryItem, such as {"requests": [{"sku": "SHOE-1"}]}.',
        ),
      }),
    },
    async function bulkGetInventoryItem({ bulkGetInventoryItemRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${INVENTORY_API_PATH}/bulk_get_inventory_item`,
        tokenKind: 'user',
        document: bulkGetInventoryItemRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/inventory_item/methods/bulkUpdatePriceQuantity */
  server.registerTool(
    'ebay_bulk_update_price_quantity',
    {
      description:
        'Changes the total quantity of one SKU and the price or quantity of up to 25 of its offers. Published offers change the live listing at once. eBay allows 250 changes per listing per day.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        bulkPriceQuantity: looseObject({}).describe(
          'eBay BulkPriceQuantity. Needs offerId to change an offer, sku to change total quantity. Such as {"requests": [{"offers": [{"offerId": "123", "price": {"currency": "USD", "value": "19.99"}}]}]}.',
        ),
      }),
    },
    async function bulkUpdatePriceQuantity({ bulkPriceQuantity }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${INVENTORY_API_PATH}/bulk_update_price_quantity`,
        tokenKind: 'user',
        document: bulkPriceQuantity,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/inventory_item/methods/getInventoryItem */
  server.registerTool(
    'ebay_get_inventory_item',
    {
      description: 'Returns one inventory item by SKU.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        sku: string()
          .min(1)
          .describe('Your SKU of the item, from ebay_get_inventory_items.'),
      }),
    },
    async function getInventoryItem({ sku }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${INVENTORY_API_PATH}/inventory_item/${encodeURIComponent(sku)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/inventory_item/methods/createOrReplaceInventoryItem */
  server.registerTool(
    'ebay_create_or_replace_inventory_item',
    {
      description:
        'Creates an inventory item, or replaces the whole existing item, on the live account.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        sku: string()
          .min(1)
          .describe(
            'Your SKU for the item, at most 50 characters and unique in your inventory.',
          ),
        inventoryItem: looseObject({}).describe(
          'eBay InventoryItem. Replaces the whole item, so send every field to keep. Publishing needs availability, condition and product.title. Such as {"product": {"title": "Red shoes"}, "condition": "NEW", "availability": {"shipToLocationAvailability": {"quantity": 5}}}.',
        ),
      }),
    },
    async function createOrReplaceInventoryItem({ sku, inventoryItem }) {
      const ebayReply = await client.sendRequest({
        method: 'PUT',
        path: `${INVENTORY_API_PATH}/inventory_item/${encodeURIComponent(sku)}`,
        tokenKind: 'user',
        document: inventoryItem,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/inventory_item/methods/deleteInventoryItem */
  server.registerTool(
    'ebay_delete_inventory_item',
    {
      description:
        'Deletes an inventory item. Also deletes its unpublished offers, ends its single-variation listings and removes it from variation listings and groups.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        sku: string()
          .min(1)
          .describe(
            'The SKU of the item to delete, from ebay_get_inventory_items.',
          ),
      }),
    },
    async function deleteInventoryItem({ sku }) {
      const ebayReply = await client.sendRequest({
        method: 'DELETE',
        path: `${INVENTORY_API_PATH}/inventory_item/${encodeURIComponent(sku)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/inventory_item/methods/getInventoryItems */
  server.registerTool(
    'ebay_get_inventory_items',
    {
      description:
        'Returns all inventory items of the seller, one page at a time.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        limit: int()
          .min(1)
          .max(200)
          .optional()
          .describe('How many inventory items to return per page.'),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'The page number, not the number of items to skip. The first page is 0, which is the default.',
          ),
      }),
    },
    async function getInventoryItems({ limit, offset }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${INVENTORY_API_PATH}/inventory_item`,
        tokenKind: 'user',
        query: { limit, offset },
      });
      return createToolReply(ebayReply);
    },
  );
}

export function registerProductCompatibilityTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/product_compatibility/methods/getProductCompatibility */
  server.registerTool(
    'ebay_get_product_compatibility',
    {
      description:
        'Returns the list of products, such as vehicles, that an inventory item is compatible with.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        sku: string()
          .min(1)
          .describe(
            'The SKU of the inventory item whose compatibility list to return.',
          ),
      }),
    },
    async function getProductCompatibility({ sku }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${INVENTORY_API_PATH}/inventory_item/${encodeURIComponent(sku)}/product_compatibility`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/product_compatibility/methods/createOrReplaceProductCompatibility */
  server.registerTool(
    'ebay_create_or_replace_product_compatibility',
    {
      description:
        'Creates or replaces the whole compatibility list of an inventory item. Currently only for motor vehicle parts and accessories.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        sku: string()
          .min(1)
          .describe(
            'The SKU of the inventory item that gets the compatibility list.',
          ),
        compatibility: looseObject({}).describe(
          'eBay Compatibility. Replaces the whole list. Make, model and year are typically required. Such as {"compatibleProducts": [{"compatibilityProperties": [{"name": "make", "value": "Toyota"}, {"name": "model", "value": "Camry"}, {"name": "year", "value": "2018"}]}]}.',
        ),
      }),
    },
    async function createOrReplaceProductCompatibility({ sku, compatibility }) {
      const ebayReply = await client.sendRequest({
        method: 'PUT',
        path: `${INVENTORY_API_PATH}/inventory_item/${encodeURIComponent(sku)}/product_compatibility`,
        tokenKind: 'user',
        document: compatibility,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/product_compatibility/methods/deleteProductCompatibility */
  server.registerTool(
    'ebay_delete_product_compatibility',
    {
      description:
        'Deletes the whole compatibility list of an inventory item on the live account.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        sku: string()
          .min(1)
          .describe(
            'The SKU of the inventory item whose compatibility list to delete.',
          ),
      }),
    },
    async function deleteProductCompatibility({ sku }) {
      const ebayReply = await client.sendRequest({
        method: 'DELETE',
        path: `${INVENTORY_API_PATH}/inventory_item/${encodeURIComponent(sku)}/product_compatibility`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );
}
