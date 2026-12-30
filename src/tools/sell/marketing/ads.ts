import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string, int } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { MARKETING_API_PATH } from './api-path.js';
import { campaignIdField } from './campaign-id-field.js';

const fieldgroupsField = string()
  .optional()
  .describe('Set it to VIDEO to also get the video ad settings.');

const BULK_CREATE_ADS_BY_INVENTORY_REFERENCE_DESCRIPTION =
  'eBay BulkCreateAdsByInventoryReferenceRequest. Cost Per Sale needs bidPercentage. Such as {"requests": [{"inventoryReferenceId": "SKU-1", "inventoryReferenceType": "INVENTORY_ITEM", "bidPercentage": "5.0"}]}.';

const BULK_CREATE_AD_DESCRIPTION =
  'eBay BulkCreateAdRequest. Cost Per Sale needs bidPercentage. Such as {"requests": [{"listingId": "123456789012", "bidPercentage": "5.0"}]}.';

export function registerAdTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad/methods/bulkCreateAdsByInventoryReference */
  server.registerTool(
    'ebay_bulk_create_ads_by_inventory_reference',
    {
      description:
        'Promotes several Inventory API listings by adding ads to a live Cost Per Sale campaign. Not for Cost Per Click.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: campaignIdField,
        bulkCreateAdsByInventoryReferenceRequest: looseObject({}).describe(
          BULK_CREATE_ADS_BY_INVENTORY_REFERENCE_DESCRIPTION,
        ),
      }),
    },
    async function bulkCreateAdsByInventoryReference({
      campaignId,
      bulkCreateAdsByInventoryReferenceRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/bulk_create_ads_by_inventory_reference`,
        tokenKind: 'user',
        document: bulkCreateAdsByInventoryReferenceRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad/methods/bulkCreateAdsByListingId */
  server.registerTool(
    'ebay_bulk_create_ads_by_listing_id',
    {
      description:
        'Adds up to 500 listings by listing ID to a live campaign. Manual targeting Cost Per Click campaigns need an ad group first.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: campaignIdField,
        bulkCreateAdRequest: looseObject({}).describe(
          BULK_CREATE_AD_DESCRIPTION,
        ),
      }),
    },
    async function bulkCreateAdsByListingId({
      campaignId,
      bulkCreateAdRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/bulk_create_ads_by_listing_id`,
        tokenKind: 'user',
        document: bulkCreateAdRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad/methods/bulkDeleteAdsByInventoryReference */
  server.registerTool(
    'ebay_bulk_delete_ads_by_inventory_reference',
    {
      description:
        'Removes ads from a cost-per-sale campaign, chosen by SKU or item group. The listings stay live.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: campaignIdField,
        bulkDeleteAdsByInventoryReferenceRequest: looseObject({}).describe(
          'eBay BulkDeleteAdsByInventoryReferenceRequest, such as {"requests": [{"inventoryReferenceId": "SKU-1", "inventoryReferenceType": "INVENTORY_ITEM"}]}.',
        ),
      }),
    },
    async function bulkDeleteAdsByInventoryReference({
      campaignId,
      bulkDeleteAdsByInventoryReferenceRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/bulk_delete_ads_by_inventory_reference`,
        tokenKind: 'user',
        document: bulkDeleteAdsByInventoryReferenceRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad/methods/bulkDeleteAdsByListingId */
  server.registerTool(
    'ebay_bulk_delete_ads_by_listing_id',
    {
      description:
        'Removes ads from a cost-per-sale campaign, chosen by listing ID. The listings stay live.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: campaignIdField,
        bulkDeleteAdRequest: looseObject({}).describe(
          'eBay BulkDeleteAdRequest, such as {"requests": [{"listingId": "123456789012"}]}.',
        ),
      }),
    },
    async function bulkDeleteAdsByListingId({
      campaignId,
      bulkDeleteAdRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/bulk_delete_ads_by_listing_id`,
        tokenKind: 'user',
        document: bulkDeleteAdRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad/methods/bulkUpdateAdsBidByInventoryReference */
  server.registerTool(
    'ebay_bulk_update_ads_bid_by_inventory_reference',
    {
      description:
        "Changes the bid percentage of several ads in a campaign, found by the seller's inventory reference IDs. Only for Cost Per Sale campaigns, not Cost Per Click.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: campaignIdField,
        bulkCreateAdsByInventoryReferenceRequest: looseObject({}).describe(
          BULK_CREATE_ADS_BY_INVENTORY_REFERENCE_DESCRIPTION,
        ),
      }),
    },
    async function bulkUpdateAdsBidByInventoryReference({
      campaignId,
      bulkCreateAdsByInventoryReferenceRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/bulk_update_ads_bid_by_inventory_reference`,
        tokenKind: 'user',
        document: bulkCreateAdsByInventoryReferenceRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad/methods/bulkUpdateAdsBidByListingId */
  server.registerTool(
    'ebay_bulk_update_ads_bid_by_listing_id',
    {
      description:
        'Changes the bid percentage of several ads in a campaign, found by their eBay listing IDs. Only for Cost Per Sale campaigns, not Cost Per Click.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: campaignIdField,
        bulkCreateAdRequest: looseObject({}).describe(
          BULK_CREATE_AD_DESCRIPTION,
        ),
      }),
    },
    async function bulkUpdateAdsBidByListingId({
      campaignId,
      bulkCreateAdRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/bulk_update_ads_bid_by_listing_id`,
        tokenKind: 'user',
        document: bulkCreateAdRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad/methods/bulkUpdateAdsStatus */
  server.registerTool(
    'ebay_bulk_update_ads_status',
    {
      description:
        'Changes the status of several ads in a campaign at once. Only for select partners approved for the priority strategy program.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: campaignIdField,
        bulkUpdateAdStatusRequest: looseObject({}).describe(
          'eBay BulkUpdateAdStatusRequest, such as {"requests": [{"adId": "123", "adStatus": "PAUSED"}]}.',
        ),
      }),
    },
    async function bulkUpdateAdsStatus({
      campaignId,
      bulkUpdateAdStatusRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/bulk_update_ads_status`,
        tokenKind: 'user',
        document: bulkUpdateAdStatusRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad/methods/bulkUpdateAdsStatusByListingId */
  server.registerTool(
    'ebay_bulk_update_ads_status_by_listing_id',
    {
      description:
        'Changes the status of several live ads in a campaign at once, found by their eBay listing IDs.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: campaignIdField,
        bulkUpdateAdStatusByListingIdRequest: looseObject({}).describe(
          'eBay BulkUpdateAdStatusByListingIdRequest, such as {"requests": [{"listingId": "123456789012", "adStatus": "PAUSED"}]}.',
        ),
      }),
    },
    async function bulkUpdateAdsStatusByListingId({
      campaignId,
      bulkUpdateAdStatusByListingIdRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/bulk_update_ads_status_by_listing_id`,
        tokenKind: 'user',
        document: bulkUpdateAdStatusByListingIdRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad/methods/getAds */
  server.registerTool(
    'ebay_get_ads',
    {
      description:
        'Lists the ads of one campaign, for Trading API and Inventory API listings.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        adGroupIds: string()
          .optional()
          .describe(
            'A comma-separated list of ad group IDs. The results will be filtered to only include active ads for these ad groups.',
          ),
        adStatus: string()
          .optional()
          .describe(
            'A comma-separated list of ad statuses. The results will be filtered to only include the given statuses of the ad.',
          ),
        campaignId: campaignIdField,
        fieldgroups: fieldgroupsField,
        limit: int()
          .min(1)
          .max(500)
          .optional()
          .describe(
            'Specifies the maximum number of ads to return on a page in the paginated response.',
          ),
        listingIds: string()
          .optional()
          .describe('A comma-separated list of listing IDs.'),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'Specifies the number of ads to skip in the result set before returning the first ad in the paginated response.',
          ),
      }),
    },
    async function getAds({
      adGroupIds,
      adStatus,
      campaignId,
      fieldgroups,
      limit,
      listingIds,
      offset,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/ad`,
        tokenKind: 'user',
        query: {
          ad_group_ids: adGroupIds,
          ad_status: adStatus,
          fieldgroups,
          limit,
          listing_ids: listingIds,
          offset,
        },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad/methods/createAdByListingId */
  server.registerTool(
    'ebay_create_ad_by_listing_id',
    {
      description:
        'Adds one listing, by listing ID, to a live campaign. Manual targeting Cost Per Click campaigns need an ad group first.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: campaignIdField,
        createAdRequest: looseObject({}).describe(
          'eBay CreateAdRequest. Cost Per Sale needs bidPercentage; manual Cost Per Click needs adGroupId. Such as {"listingId": "123456789012", "bidPercentage": "5.0"}.',
        ),
      }),
    },
    async function createAdByListingId({ campaignId, createAdRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/ad`,
        tokenKind: 'user',
        document: createAdRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad/methods/createAdsByInventoryReference */
  server.registerTool(
    'ebay_create_ads_by_inventory_reference',
    {
      description:
        'Promotes one Inventory API item or item group by adding ads to a live Cost Per Sale campaign. Not for Cost Per Click.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: campaignIdField,
        createAdsByInventoryReferenceRequest: looseObject({}).describe(
          'eBay CreateAdsByInventoryReferenceRequest. Cost Per Sale needs bidPercentage. Such as {"inventoryReferenceId": "SKU-1", "inventoryReferenceType": "INVENTORY_ITEM", "bidPercentage": "5.0"}.',
        ),
      }),
    },
    async function createAdsByInventoryReference({
      campaignId,
      createAdsByInventoryReferenceRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/create_ads_by_inventory_reference`,
        tokenKind: 'user',
        document: createAdsByInventoryReferenceRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad/methods/getAd */
  server.registerTool(
    'ebay_get_ad',
    {
      description: 'Returns one ad of a campaign, by its ad ID.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        adId: string().min(1).describe('The ad ID, from ebay_get_ads.'),
        campaignId: campaignIdField,
        fieldgroups: fieldgroupsField,
      }),
    },
    async function getAd({ adId, campaignId, fieldgroups }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/ad/${encodeURIComponent(adId)}`,
        tokenKind: 'user',
        query: { fieldgroups },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad/methods/deleteAd */
  server.registerTool(
    'ebay_delete_ad',
    {
      description:
        'Removes one ad from a live Cost Per Sale campaign. For Cost Per Click, set it to ARCHIVED with ebay_bulk_update_ads_status_by_listing_id.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        adId: string()
          .min(1)
          .describe('The ID of the ad to remove, from ebay_get_ads.'),
        campaignId: campaignIdField,
      }),
    },
    async function deleteAd({ adId, campaignId }) {
      const ebayReply = await client.sendRequest({
        method: 'DELETE',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/ad/${encodeURIComponent(adId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad/methods/deleteAdsByInventoryReference */
  server.registerTool(
    'ebay_delete_ads_by_inventory_reference',
    {
      description:
        'Removes the ads of one SKU or item group from a cost-per-sale campaign. The listings stay live.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: campaignIdField,
        deleteAdsByInventoryReferenceRequest: looseObject({}).describe(
          'eBay DeleteAdsByInventoryReferenceRequest, such as {"inventoryReferenceId": "SKU-1", "inventoryReferenceType": "INVENTORY_ITEM"}.',
        ),
      }),
    },
    async function deleteAdsByInventoryReference({
      campaignId,
      deleteAdsByInventoryReferenceRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/delete_ads_by_inventory_reference`,
        tokenKind: 'user',
        document: deleteAdsByInventoryReferenceRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad/methods/getAdsByInventoryReference */
  server.registerTool(
    'ebay_get_ads_by_inventory_reference',
    {
      description:
        "Returns a campaign's ads for one Inventory API item or item group. Only for Cost Per Sale campaigns.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        campaignId: campaignIdField,
        inventoryReferenceId: string()
          .min(1)
          .describe(
            'For INVENTORY_ITEM, an item ID or SKU. For INVENTORY_ITEM_GROUP, the multi-variation item ID or inventoryItemGroupKey.',
          ),
        inventoryReferenceType: string()
          .min(1)
          .describe(
            'What the ID refers to: INVENTORY_ITEM or INVENTORY_ITEM_GROUP.',
          ),
      }),
    },
    async function getAdsByInventoryReference({
      campaignId,
      inventoryReferenceId,
      inventoryReferenceType,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/get_ads_by_inventory_reference`,
        tokenKind: 'user',
        query: {
          inventory_reference_id: inventoryReferenceId,
          inventory_reference_type: inventoryReferenceType,
        },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad/methods/updateBid */
  server.registerTool(
    'ebay_update_bid',
    {
      description:
        'Changes the bid percentage (ad rate) of one live ad. Only for Cost Per Sale campaigns, not Cost Per Click.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        adId: string()
          .min(1)
          .describe('The ID of the ad to change, from ebay_get_ads.'),
        campaignId: campaignIdField,
        updateBidPercentageRequest: looseObject({}).describe(
          'eBay UpdateBidPercentageRequest, such as {"bidPercentage": "5.0"}.',
        ),
      }),
    },
    async function updateBid({ adId, campaignId, updateBidPercentageRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/ad/${encodeURIComponent(adId)}/update_bid`,
        tokenKind: 'user',
        document: updateBidPercentageRequest,
      });
      return createToolReply(ebayReply);
    },
  );
}
