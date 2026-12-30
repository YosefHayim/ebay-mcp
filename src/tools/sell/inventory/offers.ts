import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string, int } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { INVENTORY_API_PATH } from './api-path.js';
import { limitField } from './limit-field.js';

export function registerOfferTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/offer/methods/bulkCreateOffer */
  server.registerTool(
    'ebay_bulk_create_offer',
    {
      description:
        'Creates up to 25 unpublished offers for inventory items. Publish them with ebay_bulk_publish_offer.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        bulkEbayOfferDetailsWithKeys: looseObject({}).describe(
          'Up to 25 offers. Required per offer: sku, marketplaceId, format. Such as {"requests": [{"sku": "SHOE-1", "marketplaceId": "EBAY_US", "format": "FIXED_PRICE"}]}.',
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
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/offer/methods/bulkPublishOffer */
  server.registerTool(
    'ebay_bulk_publish_offer',
    {
      description:
        'Publishes up to 25 offers as live eBay listings, which may cost listing fees. Some can fail while others succeed.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        bulkOffer: looseObject({}).describe(
          'eBay BulkOffer, such as {"requests": [{"offerId": "123"}]}.',
        ),
      }),
    },
    async function bulkPublishOffer({ bulkOffer }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${INVENTORY_API_PATH}/bulk_publish_offer`,
        tokenKind: 'user',
        document: bulkOffer,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/offer/methods/getOffers */
  server.registerTool(
    'ebay_get_offers',
    {
      description: 'Returns the offers of one SKU, published or not.',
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
        offset: int()
          .min(0)
          .optional()
          .describe(
            'The page number, not the number of offers to skip. The first page is 0, which is the default.',
          ),
        sku: string()
          .optional()
          .describe(
            'Required. The SKU whose offers to return, from ebay_get_inventory_items.',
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
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/offer/methods/createOffer */
  server.registerTool(
    'ebay_create_offer',
    {
      description:
        'Creates one unpublished offer for an inventory item on one marketplace. Publish it with ebay_publish_offer.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        ebayOfferDetailsWithKeys: looseObject({}).describe(
          'Required: sku, marketplaceId, format. Publishing also needs categoryId, listingDescription, listingDuration, listingPolicies, merchantLocationKey and pricingSummary.price. Such as {"sku": "SHOE-1", "marketplaceId": "EBAY_US", "format": "FIXED_PRICE"}.',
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
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/offer/methods/getOffer */
  server.registerTool(
    'ebay_get_offer',
    {
      description: 'Returns one offer, published or not.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        offerId: string()
          .min(1)
          .describe('The offer ID, from ebay_get_offers.'),
      }),
    },
    async function getOffer({ offerId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${INVENTORY_API_PATH}/offer/${encodeURIComponent(offerId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/offer/methods/updateOffer */
  server.registerTool(
    'ebay_update_offer',
    {
      description:
        'Replaces an offer whole. If the offer is published, this changes the live listing.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        offerId: string()
          .min(1)
          .describe('The ID of the offer to update, from ebay_get_offers.'),
        ebayOfferDetailsWithId: looseObject({}).describe(
          'eBay EbayOfferDetailsWithId. Replaces the whole offer, so send every current field, even unchanged ones. Such as {"categoryId": "15709", "availableQuantity": 5, "pricingSummary": {"price": {"currency": "USD", "value": "19.99"}}}.',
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
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/offer/methods/deleteOffer */
  server.registerTool(
    'ebay_delete_offer',
    {
      description:
        'Deletes an offer for good. If the offer is published, this also ends the listing on eBay, or removes that variation from it. Ask the seller first.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        offerId: string()
          .min(1)
          .describe('The ID of the offer to delete, from ebay_get_offers.'),
      }),
    },
    async function deleteOffer({ offerId }) {
      const ebayReply = await client.sendRequest({
        method: 'DELETE',
        path: `${INVENTORY_API_PATH}/offer/${encodeURIComponent(offerId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/offer/methods/getListingFees */
  server.registerTool(
    'ebay_get_listing_fees',
    {
      description:
        'Returns the expected listing fees for up to 250 unpublished offers, as totals per marketplace, not per offer.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        offerKeysWithId: looseObject({}).describe(
          'eBay OfferKeysWithId, such as {"offers": [{"offerId": "123"}]}.',
        ),
      }),
    },
    async function getListingFees({ offerKeysWithId }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${INVENTORY_API_PATH}/offer/get_listing_fees`,
        tokenKind: 'user',
        document: offerKeysWithId,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/offer/methods/publishOffer */
  server.registerTool(
    'ebay_publish_offer',
    {
      description:
        'Publishes one offer as a live eBay listing, which may cost listing fees. For variations use ebay_publish_offer_by_inventory_item_group.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        offerId: string()
          .min(1)
          .describe(
            'The ID of the unpublished offer to publish, from ebay_get_offers.',
          ),
      }),
    },
    async function publishOffer({ offerId }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${INVENTORY_API_PATH}/offer/${encodeURIComponent(offerId)}/publish`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/offer/methods/publishOfferByInventoryItemGroup */
  server.registerTool(
    'ebay_publish_offer_by_inventory_item_group',
    {
      description:
        'Publishes all offers of an inventory item group as one live multiple-variation listing, which may cost listing fees.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        publishByInventoryItemGroupRequest: looseObject({}).describe(
          'eBay PublishByInventoryItemGroupRequest, such as {"inventoryItemGroupKey": "TEE", "marketplaceId": "EBAY_US"}.',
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
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/offer/methods/withdrawOffer */
  server.registerTool(
    'ebay_withdraw_offer',
    {
      description:
        'Ends the live single-variation listing of an offer. The offer is kept as unpublished and can be published again.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        offerId: string()
          .min(1)
          .describe(
            'The ID of the published offer to withdraw, from ebay_get_offers.',
          ),
      }),
    },
    async function withdrawOffer({ offerId }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${INVENTORY_API_PATH}/offer/${encodeURIComponent(offerId)}/withdraw`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/offer/methods/withdrawOfferByInventoryItemGroup */
  server.registerTool(
    'ebay_withdraw_offer_by_inventory_item_group',
    {
      description:
        'Ends the live multiple-variation listing of an inventory item group. The group and its offers are kept, unpublished.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        withdrawByInventoryItemGroupRequest: looseObject({}).describe(
          'eBay WithdrawByInventoryItemGroupRequest, such as {"inventoryItemGroupKey": "TEE", "marketplaceId": "EBAY_US"}.',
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
      return createToolReply(ebayReply);
    },
  );
}
