import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';

import type { EbayClient } from '../ebay/ebay-client.js';

const INVENTORY_API_PATH = '/sell/inventory/v1';
const limitField = string()
  .optional()
  .describe(
    'The value passed in this query parameter sets the maximum number of records to return per page of data.',
  );

function registerInventoryItemTools(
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
        bulkInventoryItem: looseObject({}).describe('eBay BulkInventoryItem.'),
      }),
    },
    async function bulkCreateOrReplaceInventoryItem({ bulkInventoryItem }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${INVENTORY_API_PATH}/bulk_create_or_replace_inventory_item`,
        tokenKind: 'user',
        document: bulkInventoryItem,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
          'eBay BulkGetInventoryItem.',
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
        bulkPriceQuantity: looseObject({}).describe('eBay BulkPriceQuantity.'),
      }),
    },
    async function bulkUpdatePriceQuantity({ bulkPriceQuantity }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${INVENTORY_API_PATH}/bulk_update_price_quantity`,
        tokenKind: 'user',
        document: bulkPriceQuantity,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
        inventoryItem: looseObject({}).describe('eBay InventoryItem.'),
      }),
    },
    async function createOrReplaceInventoryItem({ sku, inventoryItem }) {
      const ebayReply = await client.sendRequest({
        method: 'PUT',
        path: `${INVENTORY_API_PATH}/inventory_item/${encodeURIComponent(sku)}`,
        tokenKind: 'user',
        document: inventoryItem,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
        limit: limitField,
        offset: string()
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerProductCompatibilityTools(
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
        compatibility: looseObject({}).describe('eBay Compatibility.'),
      }),
    },
    async function createOrReplaceProductCompatibility({ sku, compatibility }) {
      const ebayReply = await client.sendRequest({
        method: 'PUT',
        path: `${INVENTORY_API_PATH}/inventory_item/${encodeURIComponent(sku)}/product_compatibility`,
        tokenKind: 'user',
        document: compatibility,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerInventoryItemGroupTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/inventory_item_group/methods/getInventoryItemGroup */
  server.registerTool(
    'ebay_get_inventory_item_group',
    {
      description:
        'This call retrieves the inventory item group for a given inventoryItemGroupKey value.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        inventoryItemGroupKey: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the inventory item group being retrieved.',
          ),
      }),
    },
    async function getInventoryItemGroup({ inventoryItemGroupKey }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${INVENTORY_API_PATH}/inventory_item_group/${encodeURIComponent(inventoryItemGroupKey)}`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/inventory_item_group/methods/createOrReplaceInventoryItemGroup */
  server.registerTool(
    'ebay_create_or_replace_inventory_item_group',
    {
      description:
        'This call creates a new inventory item group or updates an existing inventory item group.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        inventoryItemGroupKey: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the inventory item group being created or updated.',
          ),
        inventoryItemGroup: looseObject({}).describe(
          'eBay InventoryItemGroup.',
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/inventory_item_group/methods/deleteInventoryItemGroup */
  server.registerTool(
    'ebay_delete_inventory_item_group',
    {
      description:
        'This call deletes the inventory item group for a given inventoryItemGroupKey value.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        inventoryItemGroupKey: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the inventory item group being deleted.',
          ),
      }),
    },
    async function deleteInventoryItemGroup({ inventoryItemGroupKey }) {
      const ebayReply = await client.sendRequest({
        method: 'DELETE',
        path: `${INVENTORY_API_PATH}/inventory_item_group/${encodeURIComponent(inventoryItemGroupKey)}`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerListingTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/listing/methods/bulkMigrateListing */
  server.registerTool(
    'ebay_bulk_migrate_listing',
    {
      description:
        'This call is used to convert existing eBay Listings to the corresponding Inventory API objects.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        bulkMigrateListingRequest: looseObject({}).describe(
          'eBay BulkMigrateListing.',
        ),
      }),
    },
    async function bulkMigrateListing({ bulkMigrateListingRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${INVENTORY_API_PATH}/bulk_migrate_listing`,
        tokenKind: 'user',
        document: bulkMigrateListingRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/listing/methods/getSkuLocationMapping */
  server.registerTool(
    'ebay_get_sku_location_mapping',
    {
      description:
        'This method allows sellers to retrieve the locations mapped to a specific SKU within a listing.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        listingId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the listing that the SKU belongs to for which all mapped locations will be retrieved.',
          ),
        sku: string()
          .min(1)
          .describe(
            'This path parameter specifies the seller-defined SKU value of the item/variation for which location mappings will be retrieved.',
          ),
      }),
    },
    async function getSkuLocationMapping({ listingId, sku }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${INVENTORY_API_PATH}/listing/${encodeURIComponent(listingId)}/sku/${encodeURIComponent(sku)}/locations`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/listing/methods/createOrReplaceSkuLocationMapping */
  server.registerTool(
    'ebay_create_or_replace_sku_location_mapping',
    {
      description:
        'This method allows sellers to map multiple fulfillment center locations to single-SKU listing, or to a single SKU within a multiple-variation listing.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        listingId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the listing for which multiple fulfillment center locations will be mapped to a SKU within that listing.',
          ),
        sku: string()
          .min(1)
          .describe(
            'This path parameter specifies the seller-defined SKU value of the item/variation for which multiple fulfillment center locations will be mapped.',
          ),
        locationMapping: looseObject({}).describe('eBay LocationMapping.'),
      }),
    },
    async function createOrReplaceSkuLocationMapping({
      listingId,
      sku,
      locationMapping,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'PUT',
        path: `${INVENTORY_API_PATH}/listing/${encodeURIComponent(listingId)}/sku/${encodeURIComponent(sku)}/locations`,
        tokenKind: 'user',
        document: locationMapping,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/listing/methods/deleteSkuLocationMapping */
  server.registerTool(
    'ebay_delete_sku_location_mapping',
    {
      description:
        'This method allows sellers to remove all location mappings associated with a specific SKU within a listing.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        listingId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the listing that the SKU belongs to for which all mapped locations will be removed.',
          ),
        sku: string()
          .min(1)
          .describe(
            'This path parameter specifies the seller-defined SKU value of the item/variation for which location mappings will be removed.',
          ),
      }),
    },
    async function deleteSkuLocationMapping({ listingId, sku }) {
      const ebayReply = await client.sendRequest({
        method: 'DELETE',
        path: `${INVENTORY_API_PATH}/listing/${encodeURIComponent(listingId)}/sku/${encodeURIComponent(sku)}/locations`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerOfferTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/offer/methods/bulkCreateOffer */
  server.registerTool(
    'ebay_bulk_create_offer',
    {
      description:
        'This call creates multiple offers (up to 25) for specific inventory items on a specific eBay marketplace.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        bulkEbayOfferDetailsWithKeys: looseObject({}).describe(
          'eBay BulkEbayOfferDetailsWithKeys.',
        ),
      }),
    },
    async function bulkCreateOffer({ bulkEbayOfferDetailsWithKeys }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${INVENTORY_API_PATH}/bulk_create_offer`,
        tokenKind: 'user',
        document: bulkEbayOfferDetailsWithKeys,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/offer/methods/bulkPublishOffer */
  server.registerTool(
    'ebay_bulk_publish_offer',
    {
      description:
        'This call is used to convert unpublished offers (up to 25) into published offers, or live eBay listings.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        bulkOffer: looseObject({}).describe('eBay BulkOffer.'),
      }),
    },
    async function bulkPublishOffer({ bulkOffer }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${INVENTORY_API_PATH}/bulk_publish_offer`,
        tokenKind: 'user',
        document: bulkOffer,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/offer/methods/getOffers */
  server.registerTool(
    'ebay_get_offers',
    {
      description:
        'This call retrieves all existing offers for the specified SKU value.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        format: string()
          .optional()
          .describe(
            'This enumeration value sets the listing format for the offers being retrieved.',
          ),
        limit: limitField,
        marketplaceId: string()
          .optional()
          .describe('The unique identifier of the eBay marketplace.'),
        offset: string()
          .optional()
          .describe(
            'The value passed in this query parameter sets the page number to retrieve.',
          ),
        sku: string()
          .optional()
          .describe(
            'The seller-defined SKU value is passed in as a query parameter.',
          ),
      }),
    },
    async function getOffers({ format, limit, marketplaceId, offset, sku }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${INVENTORY_API_PATH}/offer`,
        tokenKind: 'user',
        query: { format, limit, marketplace_id: marketplaceId, offset, sku },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/offer/methods/createOffer */
  server.registerTool(
    'ebay_create_offer',
    {
      description:
        'This call creates an offer for a specific inventory item on a specific eBay marketplace.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        ebayOfferDetailsWithKeys: looseObject({}).describe(
          'eBay EbayOfferDetailsWithKeys.',
        ),
      }),
    },
    async function createOffer({ ebayOfferDetailsWithKeys }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${INVENTORY_API_PATH}/offer`,
        tokenKind: 'user',
        document: ebayOfferDetailsWithKeys,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/offer/methods/getOffer */
  server.registerTool(
    'ebay_get_offer',
    {
      description:
        'This call retrieves a specific published or unpublished offer.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        offerId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the offer that is to be retrieved.',
          ),
      }),
    },
    async function getOffer({ offerId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${INVENTORY_API_PATH}/offer/${encodeURIComponent(offerId)}`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/offer/methods/updateOffer */
  server.registerTool(
    'ebay_update_offer',
    {
      description:
        'This call updates an existing offer. An existing offer may be in published state (active eBay listing), or in an unpublished state and yet to be published with the publishOffer call.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        offerId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the offer being updated.',
          ),
        ebayOfferDetailsWithId: looseObject({}).describe(
          'eBay EbayOfferDetailsWithId.',
        ),
      }),
    },
    async function updateOffer({ offerId, ebayOfferDetailsWithId }) {
      const ebayReply = await client.sendRequest({
        method: 'PUT',
        path: `${INVENTORY_API_PATH}/offer/${encodeURIComponent(offerId)}`,
        tokenKind: 'user',
        document: ebayOfferDetailsWithId,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/offer/methods/deleteOffer */
  server.registerTool(
    'ebay_delete_offer',
    {
      description:
        'If used against an unpublished offer, this call will permanently delete that offer.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        offerId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the offer being deleted.',
          ),
      }),
    },
    async function deleteOffer({ offerId }) {
      const ebayReply = await client.sendRequest({
        method: 'DELETE',
        path: `${INVENTORY_API_PATH}/offer/${encodeURIComponent(offerId)}`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/offer/methods/getListingFees */
  server.registerTool(
    'ebay_get_listing_fees',
    {
      description:
        'This call is used to retrieve the expected listing fees for up to 250 unpublished offers.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        offerKeysWithId: looseObject({})
          .optional()
          .describe('eBay OfferKeysWithId.'),
      }),
    },
    async function getListingFees({ offerKeysWithId }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${INVENTORY_API_PATH}/offer/get_listing_fees`,
        tokenKind: 'user',
        document: offerKeysWithId,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/offer/methods/publishOffer */
  server.registerTool(
    'ebay_publish_offer',
    {
      description:
        'This call is used to convert an unpublished offer into a published offer, or live eBay listing.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        offerId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the offer that is to be published.',
          ),
      }),
    },
    async function publishOffer({ offerId }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${INVENTORY_API_PATH}/offer/${encodeURIComponent(offerId)}/publish`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/offer/methods/publishOfferByInventoryItemGroup */
  server.registerTool(
    'ebay_publish_offer_by_inventory_item_group',
    {
      description:
        'This call is used to convert all unpublished offers associated with an inventory item group into an active, multiple-variation listing.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        publishByInventoryItemGroupRequest: looseObject({}).describe(
          'eBay PublishByInventoryItemGroupRequest.',
        ),
      }),
    },
    async function publishOfferByInventoryItemGroup({
      publishByInventoryItemGroupRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${INVENTORY_API_PATH}/offer/publish_by_inventory_item_group`,
        tokenKind: 'user',
        document: publishByInventoryItemGroupRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/offer/methods/withdrawOffer */
  server.registerTool(
    'ebay_withdraw_offer',
    {
      description:
        'This call is used to end a single-variation listing that is associated with the specified offer.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        offerId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the offer that is to be withdrawn.',
          ),
      }),
    },
    async function withdrawOffer({ offerId }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${INVENTORY_API_PATH}/offer/${encodeURIComponent(offerId)}/withdraw`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/offer/methods/withdrawOfferByInventoryItemGroup */
  server.registerTool(
    'ebay_withdraw_offer_by_inventory_item_group',
    {
      description:
        'This call is used to end a multiple-variation eBay listing that is associated with the specified inventory item group.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        withdrawByInventoryItemGroupRequest: looseObject({}).describe(
          'eBay WithdrawByInventoryItemGroupRequest.',
        ),
      }),
    },
    async function withdrawOfferByInventoryItemGroup({
      withdrawByInventoryItemGroupRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${INVENTORY_API_PATH}/offer/withdraw_by_inventory_item_group`,
        tokenKind: 'user',
        document: withdrawByInventoryItemGroupRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerLocationTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/location/methods/getInventoryLocation */
  server.registerTool(
    'ebay_get_inventory_location',
    {
      description:
        'This call retrieves all defined details of the inventory location that is specified by the merchantLocationKey path parameter.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        merchantLocationKey: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique merchant-defined key (ID) for an inventory location that is being retrieved.',
          ),
      }),
    },
    async function getInventoryLocation({ merchantLocationKey }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${INVENTORY_API_PATH}/location/${encodeURIComponent(merchantLocationKey)}`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
            'This path parameter specifies the unique, seller-defined key (ID) for an inventory location.',
          ),
        inventoryLocationFull: looseObject({}).describe(
          'eBay InventoryLocationFull.',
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/location/methods/deleteInventoryLocation */
  server.registerTool(
    'ebay_delete_inventory_location',
    {
      description:
        'This call deletes the inventory location that is specified in the merchantLocationKey path parameter.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        merchantLocationKey: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique merchant-defined key (ID) for the inventory location that is to be deleted.',
          ),
      }),
    },
    async function deleteInventoryLocation({ merchantLocationKey }) {
      const ebayReply = await client.sendRequest({
        method: 'DELETE',
        path: `${INVENTORY_API_PATH}/location/${encodeURIComponent(merchantLocationKey)}`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/location/methods/disableInventoryLocation */
  server.registerTool(
    'ebay_disable_inventory_location',
    {
      description:
        'This call disables the inventory location that is specified in the merchantLocationKey path parameter.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        merchantLocationKey: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique merchant-defined key (ID) for an inventory location that is to be disabled.',
          ),
      }),
    },
    async function disableInventoryLocation({ merchantLocationKey }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${INVENTORY_API_PATH}/location/${encodeURIComponent(merchantLocationKey)}/disable`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/location/methods/enableInventoryLocation */
  server.registerTool(
    'ebay_enable_inventory_location',
    {
      description:
        'This call enables a disabled inventory location that is specified in the merchantLocationKey path parameter.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        merchantLocationKey: string()
          .min(1)
          .describe(
            'This path parameter specifies unique merchant-defined key (ID) for a disabled inventory location that is to be enabled.',
          ),
      }),
    },
    async function enableInventoryLocation({ merchantLocationKey }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${INVENTORY_API_PATH}/location/${encodeURIComponent(merchantLocationKey)}/enable`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/location/methods/getInventoryLocations */
  server.registerTool(
    'ebay_get_inventory_locations',
    {
      description:
        "This call retrieves all defined details for every inventory location associated with the seller's account.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        limit: limitField,
        offset: string()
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
            'This path parameter specifies the unique merchant-defined key (ID) for an inventory location that is to be updated.',
          ),
        inventoryLocation: looseObject({}).describe('eBay InventoryLocation.'),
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

export function registerSellInventoryTools(
  server: McpServer,
  client: EbayClient,
): void {
  registerInventoryItemTools(server, client);
  registerProductCompatibilityTools(server, client);
  registerInventoryItemGroupTools(server, client);
  registerListingTools(server, client);
  registerOfferTools(server, client);
  registerLocationTools(server, client);
}
