import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string, int } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { MARKETING_API_PATH } from './api-path.js';
import { campaignIdField } from './campaign-id-field.js';

export function registerCampaignTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/campaign/methods/cloneCampaign */
  server.registerTool(
    'ebay_clone_campaign',
    {
      description:
        'Creates a copy of an ENDED rules-based campaign, with its selection rules. Only for Cost Per Sale campaigns.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: campaignIdField,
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
        "Lists the seller's ad campaigns, with optional filters by name, status, dates, channel, funding model or targeting type.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        campaignName: string()
          .optional()
          .describe('Return only the campaign with this name. One name only.'),
        campaignStatus: string()
          .optional()
          .describe(
            'Return only campaigns with this status, such as RUNNING, PAUSED or ENDED. One status only.',
          ),
        campaignTargetingTypes: string()
          .optional()
          .describe(
            'Return only campaigns with this targeting type: MANUAL or SMART. Left out, all types.',
          ),
        channels: string()
          .optional()
          .describe(
            'Return only campaigns on this channel: ON_SITE or OFF_SITE. Left out, all channels.',
          ),
        endDateRange: string()
          .optional()
          .describe(
            'End date range in UTC, such as 2026-09-08T00:00:00Z..2026-09-09T00:00:00Z. Open ends: 2026-09-08T00:00:00Z.. (on or after) or ..2026-09-09T00:00:00Z (on or before).',
          ),
        fundingStrategy: string()
          .optional()
          .describe(
            'Return only campaigns with this funding model: COST_PER_SALE or COST_PER_CLICK. Left out, all models.',
          ),
        limit: int()
          .min(1)
          .max(500)
          .optional()
          .describe('Campaigns per page. Default 10, maximum 500.'),
        marketplaceId: string()
          .optional()
          .describe(
            'Return only the campaigns of this eBay marketplace, such as EBAY_US.',
          ),
        offset: int()
          .min(0)
          .optional()
          .describe('Number of campaigns to skip. Default 0.'),
        startDateRange: string()
          .optional()
          .describe(
            'Start date range in UTC, such as 2026-09-08T00:00:00Z..2026-09-09T00:00:00Z. Open ends: 2026-09-08T00:00:00Z.. (on or after) or ..2026-09-09T00:00:00Z (on or before).',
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
        'Creates a Promoted Listings general, priority or offsite ad campaign in the live account, which can charge ad fees.',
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
        'Returns one campaign by its ID, with its selection rules but not its listings (see ebay_get_ads).',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        campaignId: campaignIdField,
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
        'Deletes a campaign from the live account. Only ENDED campaigns can be deleted.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        campaignId: campaignIdField,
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
      description: 'Ends a RUNNING or PAUSED campaign in the live account.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: campaignIdField,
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
        'Finds the Cost Per Sale campaigns that contain a listing. Send listingId, or inventoryReferenceId with inventoryReferenceType.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        inventoryReferenceId: string()
          .optional()
          .describe(
            'For INVENTORY_ITEM, an item ID or SKU. For INVENTORY_ITEM_GROUP, the multi-variation item ID or inventoryItemGroupKey. Send with inventoryReferenceType.',
          ),
        inventoryReferenceType: string()
          .optional()
          .describe(
            'INVENTORY_ITEM or INVENTORY_ITEM_GROUP. Send with inventoryReferenceId.',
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
        'Returns one campaign found by its exact, case-sensitive name.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        campaignName: string()
          .min(1)
          .describe(
            'The exact campaign name, case-sensitive, from ebay_get_campaigns.',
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
        'Pauses a RUNNING live campaign. Its listings cannot join another campaign meanwhile. Restart it with ebay_resume_campaign before its end date.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: campaignIdField,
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
        'Restarts a PAUSED campaign in the live account, if its end date is in the future.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: campaignIdField,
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
        "Returns eBay's suggested budget for an offsite campaign. Only for Promoted Offsite.",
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
        'Returns listing ideas to promote in a Promoted Listings campaign.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        campaignId: campaignIdField,
        categoryIds: string()
          .optional()
          .describe(
            'Up to 10 leaf category IDs, comma separated, to limit the suggestions.',
          ),
        limit: int()
          .min(1)
          .max(1000)
          .optional()
          .describe('Suggestions per page. Default 10, from 1 to 1000.'),
        offset: int()
          .min(0)
          .optional()
          .describe('Number of suggestions to skip. Default 0.'),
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
        'Returns the suggested maximum cost per click for a Smart Targeting campaign, needed to create one.',
      annotations: { readOnlyHint: true },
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
        'Changes the ad rate strategy of a live rules-based Cost Per Sale campaign.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: campaignIdField,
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
        "Changes the bidding strategy (FIXED or DYNAMIC) of a live Cost Per Click campaign, or a Smart Targeting campaign's maximum cost per click.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: campaignIdField,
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
        'Changes the daily budget of a live Cost Per Click campaign, which affects ad spend. Limit: 15 changes per day.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: campaignIdField,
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
        "Changes a live campaign's name, start date or end date. Leaving out endDate removes the current one.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: campaignIdField,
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
