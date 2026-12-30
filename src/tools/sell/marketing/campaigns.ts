import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string, int } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { MARKETING_API_PATH } from './api-path.js';

export function registerCampaignTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/campaign/methods/cloneCampaign */
  server.registerTool(
    'ebay_clone_campaign',
    {
      description:
        "This method clones (makes a copy of) the specified campaign's campaign criterion.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned identifier of the ad campaign being cloned.',
          ),
        cloneCampaignRequest: looseObject({}).describe(
          'eBay CloneCampaignRequest, such as {"campaignName": "Summer copy", "startDate": "2027-01-15T00:00:00Z", "fundingStrategy": {"fundingModel": "COST_PER_SALE", "bidPercentage": "5.0"}}.',
        ),
      }),
    },
    async function cloneCampaign({ campaignId, cloneCampaignRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/clone`,
        tokenKind: 'user',
        document: cloneCampaignRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/campaign/methods/getCampaigns */
  server.registerTool(
    'ebay_get_campaigns',
    {
      description:
        "This method retrieves the details for all of the seller's defined campaigns.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        campaignName: string()
          .optional()
          .describe(
            'This query parameter specifies the name of the campaign being retrieved.',
          ),
        campaignStatus: string()
          .optional()
          .describe(
            'This query parameter specifies the status of the campaign(s) being retrieved.',
          ),
        campaignTargetingTypes: string()
          .optional()
          .describe(
            'This query parameter specifies the targeting type of the campaign(s) to be retrieved.',
          ),
        channels: string()
          .optional()
          .describe(
            'This query parameter specifies the channel for the campaign(s) being retrieved.',
          ),
        endDateRange: string()
          .optional()
          .describe(
            "This query parameter specifies the range of a campaign's end date.",
          ),
        fundingStrategy: string()
          .optional()
          .describe(
            'This query parameter specifies the funding strategy for the campaign(s) being retrieved.',
          ),
        limit: int()
          .min(1)
          .max(500)
          .optional()
          .describe(
            'This query parameter specifies the maximum number of campaigns to return on a page in the paginated response.',
          ),
        marketplaceId: string()
          .optional()
          .describe(
            'Return only the campaigns of this eBay marketplace, such as EBAY_US.',
          ),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'This query parameter specifies the number of campaigns to skip in the result set before returning the first report in the paginated response.',
          ),
        startDateRange: string()
          .optional()
          .describe(
            "This query parameter specifies the range of a campaign's start date in which to filter the results.",
          ),
      }),
    },
    async function getCampaigns({
      campaignName,
      campaignStatus,
      campaignTargetingTypes,
      channels,
      endDateRange,
      fundingStrategy,
      limit,
      marketplaceId,
      offset,
      startDateRange,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/ad_campaign`,
        tokenKind: 'user',
        query: {
          campaign_name: campaignName,
          campaign_status: campaignStatus,
          campaign_targeting_types: campaignTargetingTypes,
          channels,
          end_date_range: endDateRange,
          funding_strategy: fundingStrategy,
          limit,
          marketplace_id: marketplaceId,
          offset,
          start_date_range: startDateRange,
        },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/campaign/methods/createCampaign */
  server.registerTool(
    'ebay_create_campaign',
    {
      description:
        'This method can be used to create a Promoted Listings general, priority, or offsite campaign.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        createCampaignRequest: looseObject({}).describe(
          'eBay CreateCampaignRequest. Cost Per Click needs budget; offsite needs channels ["OFF_SITE"]; Smart Targeting needs campaignTargetingType "SMART" and fundingStrategy.bidPreferences. Such as {"campaignName": "Shoes", "marketplaceId": "EBAY_US", "startDate": "2027-01-15T00:00:00Z", "fundingStrategy": {"fundingModel": "COST_PER_SALE", "bidPercentage": "5.0"}}.',
        ),
      }),
    },
    async function createCampaign({ createCampaignRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/ad_campaign`,
        tokenKind: 'user',
        document: createCampaignRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/campaign/methods/getCampaign */
  server.registerTool(
    'ebay_get_campaign',
    {
      description:
        'This method retrieves the details of a single campaign, as specified with the campaign_id query parameter.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        campaignId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned identifier of the ad campaign being retrieved.',
          ),
      }),
    },
    async function getCampaign({ campaignId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/campaign/methods/deleteCampaign */
  server.registerTool(
    'ebay_delete_campaign',
    {
      description:
        'This method deletes the campaign specified by the campaign_id query parameter.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        campaignId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned identifier of the ad campaign being deleted.',
          ),
      }),
    },
    async function deleteCampaign({ campaignId }) {
      const ebayReply = await client.sendRequest({
        method: 'DELETE',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/campaign/methods/endCampaign */
  server.registerTool(
    'ebay_end_campaign',
    {
      description:
        'This method ends an active (RUNNING) or paused campaign. Specify the campaign you want to end by supplying its campaign ID in a query parameter.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned identifier of the RUNNING or PAUSED ad campaign that is being ended.',
          ),
      }),
    },
    async function endCampaign({ campaignId }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/end`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/campaign/methods/findCampaignByAdReference */
  server.registerTool(
    'ebay_find_campaign_by_ad_reference',
    {
      description:
        'This method retrieves the campaigns containing the listing that is specified using either a listing ID, or an inventory reference ID and inventory reference type pair.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        inventoryReferenceId: string()
          .optional()
          .describe(
            'This query parameter specifies the unique identifier of a single-item listing or a multi-variation listing associated with the campaign being retrieved.',
          ),
        inventoryReferenceType: string()
          .optional()
          .describe(
            "This query parameter specifies the type of the seller's inventory reference ID, which is a listing or group of items.",
          ),
        listingId: string()
          .optional()
          .describe(
            'eBay listing IDs are generated by either the Trading API or the Inventory API when you create a listing.',
          ),
      }),
    },
    async function findCampaignByAdReference({
      inventoryReferenceId,
      inventoryReferenceType,
      listingId,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/ad_campaign/find_campaign_by_ad_reference`,
        tokenKind: 'user',
        query: {
          inventory_reference_id: inventoryReferenceId,
          inventory_reference_type: inventoryReferenceType,
          listing_id: listingId,
        },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/campaign/methods/getCampaignByName */
  server.registerTool(
    'ebay_get_campaign_by_name',
    {
      description:
        'This method retrieves the details of a single campaign, as specified with the campaign_name query parameter.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        campaignName: string()
          .min(1)
          .describe(
            'This query parameter specifies name of the campaign being retrieved.',
          ),
      }),
    },
    async function getCampaignByName({ campaignName }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/ad_campaign/get_campaign_by_name`,
        tokenKind: 'user',
        query: { campaign_name: campaignName },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/campaign/methods/pauseCampaign */
  server.registerTool(
    'ebay_pause_campaign',
    {
      description:
        "This method pauses an active (RUNNING) campaign. You can restart the campaign by calling resumeCampaign, as long as the campaign's end date is in the future.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned identifier of the RUNNING ad campaign being paused.',
          ),
      }),
    },
    async function pauseCampaign({ campaignId }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/pause`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/campaign/methods/resumeCampaign */
  server.registerTool(
    'ebay_resume_campaign',
    {
      description:
        'This method resumes a paused campaign, as long as its end date is in the future.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned identifier of the paused ad campaign that is being resumed.',
          ),
      }),
    },
    async function resumeCampaign({ campaignId }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/resume`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/campaign/methods/suggestBudget */
  server.registerTool(
    'ebay_suggest_budget',
    {
      description:
        'This method allows sellers to retrieve the suggested budget for an offsite campaign.',
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function suggestBudget() {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/ad_campaign/suggest_budget`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/campaign/methods/suggestItems */
  server.registerTool(
    'ebay_suggest_items',
    {
      description:
        'This method allows sellers to obtain ideas for listings, which can be targeted for Promoted Listings campaigns.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        campaignId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned identifier of the ad campaign for which suggestions are being provided.',
          ),
        categoryIds: string()
          .optional()
          .describe(
            'Specifies the category ID that is used to limit the results.',
          ),
        limit: int()
          .min(1)
          .max(1000)
          .optional()
          .describe(
            'Specifies the maximum number of campaigns to return on a page in the paginated response.',
          ),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'Specifies the number of campaigns to skip in the result set before returning the first report in the paginated response.',
          ),
      }),
    },
    async function suggestItems({ campaignId, categoryIds, limit, offset }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/suggest_items`,
        tokenKind: 'user',
        query: { category_ids: categoryIds, limit, offset },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/campaign/methods/suggestMaxCpc */
  server.registerTool(
    'ebay_suggest_max_cpc',
    {
      description:
        'This method allows sellers to retrieve the suggested maximum cost-per-click value for a smart targeting campaign.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        suggestMaxCpcRequest: looseObject({}).describe(
          'eBay SuggestMaxCpcRequest, such as {"marketplaceId": "EBAY_US", "listingIds": ["123456789012"]}.',
        ),
      }),
    },
    async function suggestMaxCpc({ suggestMaxCpcRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/ad_campaign/suggest_max_cpc`,
        tokenKind: 'user',
        document: suggestMaxCpcRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/campaign/methods/updateAdRateStrategy */
  server.registerTool(
    'ebay_update_ad_rate_strategy',
    {
      description:
        'This method updates the ad rate strategy for an existing rules-based general strategy ad campaign that uses the Cost Per Sale (CPS) funding model.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned identifier of the ad campaign for which the ad rate strategy is being updated.',
          ),
        updateAdrateStrategyRequest: looseObject({}).describe(
          'eBay UpdateAdrateStrategyRequest. Leave out bidPercentage for DYNAMIC. Such as {"adRateStrategy": "FIXED", "bidPercentage": "5.0"}.',
        ),
      }),
    },
    async function updateAdRateStrategy({
      campaignId,
      updateAdrateStrategyRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/update_ad_rate_strategy`,
        tokenKind: 'user',
        document: updateAdrateStrategyRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/campaign/methods/updateBiddingStrategy */
  server.registerTool(
    'ebay_update_bidding_strategy',
    {
      description:
        'This method allows sellers to change the bidding strategy for a specified Cost Per Click (CPC) campaign that uses manual targeting.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned identifier of the ad campaign for which the keyword bidding strategy is being updated.',
          ),
        updateBiddingStrategyRequest: looseObject({}).describe(
          'eBay UpdateBiddingStrategyRequest, such as {"biddingStrategy": "FIXED"}. For Smart Targeting, bidPreferences sets the maximum cost per click.',
        ),
      }),
    },
    async function updateBiddingStrategy({
      campaignId,
      updateBiddingStrategyRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/update_bidding_strategy`,
        tokenKind: 'user',
        document: updateBiddingStrategyRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/campaign/methods/updateCampaignBudget */
  server.registerTool(
    'ebay_update_campaign_budget',
    {
      description:
        'This method updates the daily budget for a priority strategy campaign that uses the Cost Per Click (CPC) funding model.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned identifier of the ad campaign for which the budget is being updated.',
          ),
        updateCampaignBudgetRequest: looseObject({}).describe(
          'eBay UpdateCampaignBudgetRequest, such as {"daily": {"amount": {"currency": "USD", "value": "50.00"}}}.',
        ),
      }),
    },
    async function updateCampaignBudget({
      campaignId,
      updateCampaignBudgetRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/update_campaign_budget`,
        tokenKind: 'user',
        document: updateCampaignBudgetRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/campaign/methods/updateCampaignIdentification */
  server.registerTool(
    'ebay_update_campaign_identification',
    {
      description:
        'This method can be used to change the name of a campaign, as well as modify the start or end dates.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned identifier of the ad campaign being updated.',
          ),
        updateCampaignIdentificationRequest: looseObject({}).describe(
          'eBay UpdateCampaignIdentificationRequest. Required: campaignName, startDate (the actual one if running or paused). Leaving out endDate removes it. Such as {"campaignName": "Shoes", "startDate": "2027-01-15T00:00:00Z"}.',
        ),
      }),
    },
    async function updateCampaignIdentification({
      campaignId,
      updateCampaignIdentificationRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/update_campaign_identification`,
        tokenKind: 'user',
        document: updateCampaignIdentificationRequest,
      });
      return createToolReply(ebayReply);
    },
  );
}
