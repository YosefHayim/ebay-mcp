import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { INVENTORY_API_PATH } from './api-path.js';

export function registerListingTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/listing/methods/bulkMigrateListing */
  server.registerTool(
    'ebay_bulk_migrate_listing',
    {
      description:
        'Converts live fixed-price listings into inventory items, offers and locations. The listings need SKUs and business policies.',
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
        'Returns the fulfillment center locations mapped to one SKU of a listing. Replies 404 when none are mapped.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        listingId: string()
          .min(1)
          .describe('The listing ID that holds the SKU.'),
        sku: string()
          .min(1)
          .describe('The SKU of the item or variation in that listing.'),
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
        'Sets which fulfillment center locations one SKU of a live listing ships from, replacing earlier ones. Keep the listing ID and SKU: eBay cannot list mapped pairs.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        listingId: string()
          .min(1)
          .describe('The listing ID that holds the SKU.'),
        sku: string()
          .min(1)
          .describe(
            'The SKU of the item or variation to map. Call once for each variation.',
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
        'Removes all location mappings of one SKU in a live listing.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        listingId: string()
          .min(1)
          .describe('The listing ID that holds the SKU.'),
        sku: string()
          .min(1)
          .describe(
            'The SKU whose mappings to remove. Call once for each variation.',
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
