import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';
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
        'This call creates multiple offers (up to 25) for specific inventory items on a specific eBay marketplace.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        bulkEbayOfferDetailsWithKeys: looseObject({}).describe(
          'eBay BulkEbayOfferDetailsWithKeys. Required per offer: sku, marketplaceId. Such as {"requests": [{"sku": "SHOE-1", "marketplaceId": "EBAY_US", "format": "FIXED_PRICE"}]}.',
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
        'This call is used to convert unpublished offers (up to 25) into published offers, or live eBay listings.',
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
      return createToolReply(ebayReply);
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
          'eBay EbayOfferDetailsWithKeys. Required: sku, marketplaceId. Publishing also needs categoryId, listingDescription, listingDuration, listingPolicies, merchantLocationKey and pricingSummary.price. Such as {"sku": "SHOE-1", "marketplaceId": "EBAY_US", "format": "FIXED_PRICE"}.',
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
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/inventory/resources/offer/methods/getListingFees */
  server.registerTool(
    'ebay_get_listing_fees',
    {
      description:
        'This call is used to retrieve the expected listing fees for up to 250 unpublished offers.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        offerKeysWithId: looseObject({})
          .optional()
          .describe(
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
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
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
