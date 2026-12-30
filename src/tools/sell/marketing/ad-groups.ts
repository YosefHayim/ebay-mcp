import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string, int } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { MARKETING_API_PATH } from './api-path.js';
import { campaignIdField } from './campaign-id-field.js';

export function registerAdGroupTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad_group/methods/getAdGroups */
  server.registerTool(
    'ebay_get_ad_groups',
    {
      description:
        'Lists the ad groups of one campaign, filtered by status if wanted.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        adGroupStatus: string()
          .optional()
          .describe(
            'A comma-separated list of ad group statuses. The results will be filtered to only include the given statuses of the ad group.',
          ),
        campaignId: campaignIdField,
        limit: int()
          .min(1)
          .optional()
          .describe(
            'The number of results, from the current result set, to be returned in a single page.',
          ),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'The number of results that will be skipped in the result set.',
          ),
      }),
    },
    async function getAdGroups({ adGroupStatus, campaignId, limit, offset }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/ad_group`,
        tokenKind: 'user',
        query: { ad_group_status: adGroupStatus, limit, offset },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad_group/methods/createAdGroup */
  server.registerTool(
    'ebay_create_ad_group',
    {
      description:
        'Adds an ad group with a default bid to a manual targeting, Cost Per Click campaign in the live account.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: campaignIdField,
        createAdGroupRequest: looseObject({}).describe(
          'eBay CreateAdGroupRequest, such as {"name": "Shoes", "defaultBid": {"currency": "USD", "value": "0.50"}}.',
        ),
      }),
    },
    async function createAdGroup({ campaignId, createAdGroupRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/ad_group`,
        tokenKind: 'user',
        document: createAdGroupRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad_group/methods/getAdGroup */
  server.registerTool(
    'ebay_get_ad_group',
    {
      description: 'Returns one ad group, with its default bid and status.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        adGroupId: string()
          .min(1)
          .describe('The ad group ID, from ebay_get_ad_groups.'),
        campaignId: campaignIdField,
      }),
    },
    async function getAdGroup({ adGroupId, campaignId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/ad_group/${encodeURIComponent(adGroupId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad_group/methods/updateAdGroup */
  server.registerTool(
    'ebay_update_ad_group',
    {
      description:
        "Changes a live ad group's name, default bid or status (ACTIVE, PAUSED, ARCHIVED). An archived one cannot be made active again.",
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        adGroupId: string()
          .min(1)
          .describe('The ad group ID, from ebay_get_ad_groups.'),
        campaignId: campaignIdField,
        updateAdGroupRequest: looseObject({}).describe(
          'eBay UpdateAdGroupRequest, such as {"adGroupStatus": "PAUSED"}.',
        ),
      }),
    },
    async function updateAdGroup({
      adGroupId,
      campaignId,
      updateAdGroupRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'PUT',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/ad_group/${encodeURIComponent(adGroupId)}`,
        tokenKind: 'user',
        document: updateAdGroupRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad_group/methods/suggestBids */
  server.registerTool(
    'ebay_suggest_bids',
    {
      description:
        "Returns eBay's suggested bids for given keywords and match types.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        adGroupId: string()
          .min(1)
          .describe(
            'The ID of the ad group for the keywords, from ebay_get_ad_groups.',
          ),
        campaignId: campaignIdField,
        targetedBidRequest: looseObject({}).describe(
          'eBay TargetedBidRequest, such as {"keywords": [{"keywordText": "red shoes", "matchType": "BROAD"}]}.',
        ),
      }),
    },
    async function suggestBids({ adGroupId, campaignId, targetedBidRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/ad_group/${encodeURIComponent(adGroupId)}/suggest_bids`,
        tokenKind: 'user',
        document: targetedBidRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad_group/methods/suggestKeywords */
  server.registerTool(
    'ebay_suggest_keywords',
    {
      description:
        'Returns keyword ideas to target in a Promoted Listings campaign.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        adGroupId: string()
          .min(1)
          .describe(
            'The ID of the ad group to get ideas for, from ebay_get_ad_groups.',
          ),
        campaignId: campaignIdField,
        targetedKeywordRequest: looseObject({})
          .optional()
          .describe(
            'eBay TargetedKeywordRequest, such as {"listingIds": ["123456789012"], "matchType": "BROAD"}.',
          ),
      }),
    },
    async function suggestKeywords({
      adGroupId,
      campaignId,
      targetedKeywordRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/ad_group/${encodeURIComponent(adGroupId)}/suggest_keywords`,
        tokenKind: 'user',
        document: targetedKeywordRequest,
      });
      return createToolReply(ebayReply);
    },
  );
}
