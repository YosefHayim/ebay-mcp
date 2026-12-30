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
        'This call can be used to create and/or update up to 25 new inventory item records.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        bulkInventoryItem: looseObject({}).describe(
          'eBay BulkInventoryItem. Required per item: sku. Each item is replaced whole, so send every field to keep. Such as {"requests": [{"sku": "SHOE-1", "locale": "en_US", "condition": "NEW", "availability": {"shipToLocationAvailability": {"quantity": 5}}}]}.',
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
      description:
        'This call retrieves up to 25 inventory item records. The SKU value of each inventory item record to retrieve is specified in the request payload.',
      annotations: { readOnlyHint: false, destructiveHint: true },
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
        'This call is used by the seller to update the total ship-to-home quantity of one inventory item, and/or to update the price and/or quantity of one or more offers associated with one inventory item.',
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
      description:
        'This call retrieves the inventory item record for a given SKU.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        sku: string()
          .min(1)
          .describe(
            'This path parameter specifies the seller-defined SKU value of the product whose inventory item record you wish to retrieve.',
          ),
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
        'This call creates a new inventory item record or replaces an existing inventory item record.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        sku: string()
          .min(1)
          .describe(
            'This path parameter specifies the seller-defined SKU value for the inventory item being created or updated.',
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
        'This call is used to delete an inventory item record associated with a specified SKU.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        sku: string()
          .min(1)
          .describe(
            'This path parameter specifies the seller-defined SKU value of the product whose inventory item record you wish to delete.',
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
        "This call retrieves all inventory item records defined for the seller's account.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        limit: int()
          .min(1)
          .max(200)
          .optional()
          .describe(
            'The value passed in this query parameter sets the maximum number of records to return per page of data.',
          ),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'The value passed in this query parameter sets the page number to retrieve.',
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
        'This call is used by the seller to retrieve the list of products that are compatible with the inventory item.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        sku: string()
          .min(1)
          .describe(
            'This path parameter specifies the SKU (stock keeping unit) of the inventory item associated with the product compatibility list being retrieved.',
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
        'This call is used by the seller to create or replace a list of products that are compatible with the inventory item.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        sku: string()
          .min(1)
          .describe(
            'This path parameter specifies the SKU (stock keeping unit) of the inventory item associated with the compatibility list being created.',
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
        'This call is used by the seller to delete the list of products that are compatible with the inventory item that is associated with the compatible product list.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        sku: string()
          .min(1)
          .describe(
            'This path parameter specifies the SKU (stock keeping unit) of the inventory item that is associated with the product compatibility list that is being deleted.',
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
