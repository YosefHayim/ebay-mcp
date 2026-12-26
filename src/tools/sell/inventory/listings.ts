import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { INVENTORY_API_PATH } from './request-parts.js';

export function registerListingTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/listing/methods/bulkMigrateListing */
  server.registerTool(
    'ebay_bulk_migrate_listing',
    {
      description:
        'This call is used to convert existing eBay Listings to the corresponding Inventory API objects.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        bulkMigrateListingRequest: looseObject({}).describe(
          'eBay BulkMigrateListing, such as {"requests": [{"listingId": "110123456789"}]}.',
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
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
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
        locationMapping: looseObject({}).describe(
          'eBay LocationMapping. Replaces all mappings of the SKU. Such as {"locations": [{"merchantLocationKey": "warehouse-1"}]}.',
        ),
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
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
    },
  );
}
