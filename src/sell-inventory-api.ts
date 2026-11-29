// biome-ignore-all lint/style/noExcessiveLinesPerFile: one explicit method per endpoint keeps the API readable
import type { McpServer } from '@modelcontextprotocol/server';

import type { EbayClient } from './ebay-client.js';
import { ebayRoutes } from './ebay-routes.js';
import { routeSchema } from './ebay-route-schema.js';

interface ToolInput {
  [name: string]: unknown;
  sku?: string;
  document?: unknown;
  inventoryItemGroupKey?: string;
  listingId?: string;
  offerId?: string;
  merchantLocationKey?: string;
}

type Handler = (input: ToolInput) => Promise<unknown>;

export class SellInventoryApi {
  private readonly client: EbayClient;
  private readonly handlers: Record<string, Handler> = {
    ebay_bulk_create_or_replace_inventory_item: this.bulkCreateOrReplaceInventoryItem.bind(this),
    ebay_bulk_get_inventory_item: this.bulkGetInventoryItem.bind(this),
    ebay_bulk_update_price_quantity: this.bulkUpdatePriceQuantity.bind(this),
    ebay_get_inventory_item: this.getInventoryItem.bind(this),
    ebay_create_or_replace_inventory_item: this.createOrReplaceInventoryItem.bind(this),
    ebay_delete_inventory_item: this.deleteInventoryItem.bind(this),
    ebay_get_inventory_items: this.getInventoryItems.bind(this),
    ebay_get_product_compatibility: this.getProductCompatibility.bind(this),
    ebay_create_or_replace_product_compatibility:
      this.createOrReplaceProductCompatibility.bind(this),
    ebay_delete_product_compatibility: this.deleteProductCompatibility.bind(this),
    ebay_get_inventory_item_group: this.getInventoryItemGroup.bind(this),
    ebay_create_or_replace_inventory_item_group: this.createOrReplaceInventoryItemGroup.bind(this),
    ebay_delete_inventory_item_group: this.deleteInventoryItemGroup.bind(this),
    ebay_bulk_migrate_listing: this.bulkMigrateListing.bind(this),
    ebay_get_sku_location_mapping: this.getSkuLocationMapping.bind(this),
    ebay_create_or_replace_sku_location_mapping: this.createOrReplaceSkuLocationMapping.bind(this),
    ebay_delete_sku_location_mapping: this.deleteSkuLocationMapping.bind(this),
    ebay_bulk_create_offer: this.bulkCreateOffer.bind(this),
    ebay_bulk_publish_offer: this.bulkPublishOffer.bind(this),
    ebay_get_offers: this.getOffers.bind(this),
    ebay_create_offer: this.createOffer.bind(this),
    ebay_get_offer: this.getOffer.bind(this),
    ebay_update_offer: this.updateOffer.bind(this),
    ebay_delete_offer: this.deleteOffer.bind(this),
    ebay_get_listing_fees: this.getListingFees.bind(this),
    ebay_publish_offer: this.publishOffer.bind(this),
    ebay_publish_offer_by_inventory_item_group: this.publishOfferByInventoryItemGroup.bind(this),
    ebay_withdraw_offer: this.withdrawOffer.bind(this),
    ebay_withdraw_offer_by_inventory_item_group: this.withdrawOfferByInventoryItemGroup.bind(this),
    ebay_get_inventory_location: this.getInventoryLocation.bind(this),
    ebay_create_inventory_location: this.createInventoryLocation.bind(this),
    ebay_delete_inventory_location: this.deleteInventoryLocation.bind(this),
    ebay_disable_inventory_location: this.disableInventoryLocation.bind(this),
    ebay_enable_inventory_location: this.enableInventoryLocation.bind(this),
    ebay_get_inventory_locations: this.getInventoryLocations.bind(this),
    ebay_update_inventory_location: this.updateInventoryLocation.bind(this),
  };

  constructor(client: EbayClient) {
    this.client = client;
  }

  get toolNames(): ReadonlySet<string> {
    return new Set(Object.keys(this.handlers));
  }

  register(server: McpServer): void {
    for (const [toolName, handler] of Object.entries(this.handlers)) {
      const route = ebayRoutes.find((candidate) => candidate.toolName == toolName);

      if (route == null) {
        throw new Error(`Missing generated route ${toolName}`);
      }

      server.registerTool(
        route.toolName,
        { description: route.description, inputSchema: routeSchema(route) },
        async (input) => {
          const reply = await handler(input);
          const text = JSON.stringify(reply, null, 2);

          return {
            content: [{ type: 'text' as const, text }],
          };
        },
      );
    }
  }

  private send(method: string, path: string, document: unknown = null): Promise<unknown> {
    return this.client.sendJson({
      method,
      path,
      tokenKind: 'user',
      host: 'api',
      document,
      headerFields: null,
    });
  }

  private query(input: ToolInput, names: readonly string[]): string {
    const params = new URLSearchParams();

    for (const name of names) {
      const value = input[name];
      const hasValue = value != null;

      if (hasValue) {
        params.set(name, String(value));
      }
    }

    return params.toString();
  }

  bulkCreateOrReplaceInventoryItem(input: ToolInput): Promise<unknown> {
    return this.send(
      'POST',
      '/sell/inventory/v1/bulk_create_or_replace_inventory_item',
      input.document,
    );
  }

  bulkGetInventoryItem(input: ToolInput): Promise<unknown> {
    return this.send('POST', '/sell/inventory/v1/bulk_get_inventory_item', input.document);
  }

  bulkUpdatePriceQuantity(input: ToolInput): Promise<unknown> {
    return this.send('POST', '/sell/inventory/v1/bulk_update_price_quantity', input.document);
  }

  getInventoryItem(input: ToolInput): Promise<unknown> {
    return this.send(
      'GET',
      `/sell/inventory/v1/inventory_item/${encodeURIComponent(String(input.sku))}`,
    );
  }

  createOrReplaceInventoryItem(input: ToolInput): Promise<unknown> {
    return this.send(
      'PUT',
      `/sell/inventory/v1/inventory_item/${encodeURIComponent(String(input.sku))}`,
      input.document,
    );
  }

  deleteInventoryItem(input: ToolInput): Promise<unknown> {
    return this.send(
      'DELETE',
      `/sell/inventory/v1/inventory_item/${encodeURIComponent(String(input.sku))}`,
    );
  }

  getInventoryItems(input: ToolInput): Promise<unknown> {
    const suffix = this.query(input, ['limit', 'offset']);
    const path =
      suffix == ''
        ? '/sell/inventory/v1/inventory_item'
        : `/sell/inventory/v1/inventory_item?${suffix}`;
    return this.send('GET', path);
  }

  getProductCompatibility(input: ToolInput): Promise<unknown> {
    return this.send(
      'GET',
      `/sell/inventory/v1/inventory_item/${encodeURIComponent(String(input.sku))}/product_compatibility`,
    );
  }

  createOrReplaceProductCompatibility(input: ToolInput): Promise<unknown> {
    return this.send(
      'PUT',
      `/sell/inventory/v1/inventory_item/${encodeURIComponent(String(input.sku))}/product_compatibility`,
      input.document,
    );
  }

  deleteProductCompatibility(input: ToolInput): Promise<unknown> {
    return this.send(
      'DELETE',
      `/sell/inventory/v1/inventory_item/${encodeURIComponent(String(input.sku))}/product_compatibility`,
    );
  }

  getInventoryItemGroup(input: ToolInput): Promise<unknown> {
    return this.send(
      'GET',
      `/sell/inventory/v1/inventory_item_group/${encodeURIComponent(String(input.inventoryItemGroupKey))}`,
    );
  }

  createOrReplaceInventoryItemGroup(input: ToolInput): Promise<unknown> {
    return this.send(
      'PUT',
      `/sell/inventory/v1/inventory_item_group/${encodeURIComponent(String(input.inventoryItemGroupKey))}`,
      input.document,
    );
  }

  deleteInventoryItemGroup(input: ToolInput): Promise<unknown> {
    return this.send(
      'DELETE',
      `/sell/inventory/v1/inventory_item_group/${encodeURIComponent(String(input.inventoryItemGroupKey))}`,
    );
  }

  bulkMigrateListing(input: ToolInput): Promise<unknown> {
    return this.send('POST', '/sell/inventory/v1/bulk_migrate_listing', input.document);
  }

  getSkuLocationMapping(input: ToolInput): Promise<unknown> {
    return this.send(
      'GET',
      `/sell/inventory/v1/listing/${encodeURIComponent(String(input.listingId))}/sku/${encodeURIComponent(String(input.sku))}/locations`,
    );
  }

  createOrReplaceSkuLocationMapping(input: ToolInput): Promise<unknown> {
    return this.send(
      'PUT',
      `/sell/inventory/v1/listing/${encodeURIComponent(String(input.listingId))}/sku/${encodeURIComponent(String(input.sku))}/locations`,
      input.document,
    );
  }

  deleteSkuLocationMapping(input: ToolInput): Promise<unknown> {
    return this.send(
      'DELETE',
      `/sell/inventory/v1/listing/${encodeURIComponent(String(input.listingId))}/sku/${encodeURIComponent(String(input.sku))}/locations`,
    );
  }

  bulkCreateOffer(input: ToolInput): Promise<unknown> {
    return this.send('POST', '/sell/inventory/v1/bulk_create_offer', input.document);
  }

  bulkPublishOffer(input: ToolInput): Promise<unknown> {
    return this.send('POST', '/sell/inventory/v1/bulk_publish_offer', input.document);
  }

  getOffers(input: ToolInput): Promise<unknown> {
    const names = ['format', 'limit', 'marketplace_id', 'offset', 'sku'];
    const suffix = this.query(input, names);
    const path = suffix == '' ? '/sell/inventory/v1/offer' : `/sell/inventory/v1/offer?${suffix}`;
    return this.send('GET', path);
  }

  createOffer(input: ToolInput): Promise<unknown> {
    return this.send('POST', '/sell/inventory/v1/offer', input.document);
  }

  getOffer(input: ToolInput): Promise<unknown> {
    return this.send(
      'GET',
      `/sell/inventory/v1/offer/${encodeURIComponent(String(input.offerId))}`,
    );
  }

  updateOffer(input: ToolInput): Promise<unknown> {
    return this.send(
      'PUT',
      `/sell/inventory/v1/offer/${encodeURIComponent(String(input.offerId))}`,
      input.document,
    );
  }

  deleteOffer(input: ToolInput): Promise<unknown> {
    return this.send(
      'DELETE',
      `/sell/inventory/v1/offer/${encodeURIComponent(String(input.offerId))}`,
    );
  }

  getListingFees(input: ToolInput): Promise<unknown> {
    return this.send('POST', '/sell/inventory/v1/offer/get_listing_fees', input.document);
  }

  publishOffer(input: ToolInput): Promise<unknown> {
    return this.send(
      'POST',
      `/sell/inventory/v1/offer/${encodeURIComponent(String(input.offerId))}/publish`,
    );
  }

  publishOfferByInventoryItemGroup(input: ToolInput): Promise<unknown> {
    return this.send(
      'POST',
      '/sell/inventory/v1/offer/publish_by_inventory_item_group',
      input.document,
    );
  }

  withdrawOffer(input: ToolInput): Promise<unknown> {
    return this.send(
      'POST',
      `/sell/inventory/v1/offer/${encodeURIComponent(String(input.offerId))}/withdraw`,
    );
  }

  withdrawOfferByInventoryItemGroup(input: ToolInput): Promise<unknown> {
    return this.send(
      'POST',
      '/sell/inventory/v1/offer/withdraw_by_inventory_item_group',
      input.document,
    );
  }

  getInventoryLocation(input: ToolInput): Promise<unknown> {
    return this.send(
      'GET',
      `/sell/inventory/v1/location/${encodeURIComponent(String(input.merchantLocationKey))}`,
    );
  }

  createInventoryLocation(input: ToolInput): Promise<unknown> {
    return this.send(
      'POST',
      `/sell/inventory/v1/location/${encodeURIComponent(String(input.merchantLocationKey))}`,
      input.document,
    );
  }

  deleteInventoryLocation(input: ToolInput): Promise<unknown> {
    return this.send(
      'DELETE',
      `/sell/inventory/v1/location/${encodeURIComponent(String(input.merchantLocationKey))}`,
    );
  }

  disableInventoryLocation(input: ToolInput): Promise<unknown> {
    return this.send(
      'POST',
      `/sell/inventory/v1/location/${encodeURIComponent(String(input.merchantLocationKey))}/disable`,
    );
  }

  enableInventoryLocation(input: ToolInput): Promise<unknown> {
    return this.send(
      'POST',
      `/sell/inventory/v1/location/${encodeURIComponent(String(input.merchantLocationKey))}/enable`,
    );
  }

  getInventoryLocations(input: ToolInput): Promise<unknown> {
    const suffix = this.query(input, ['limit', 'offset']);
    const path =
      suffix == '' ? '/sell/inventory/v1/location' : `/sell/inventory/v1/location?${suffix}`;
    return this.send('GET', path);
  }

  updateInventoryLocation(input: ToolInput): Promise<unknown> {
    return this.send(
      'POST',
      `/sell/inventory/v1/location/${encodeURIComponent(String(input.merchantLocationKey))}/update_location_details`,
      input.document,
    );
  }
}
