import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string, int } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { MARKETING_API_PATH } from './api-path.js';

export function registerAdGroupTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad_group/methods/getAdGroups */
  server.registerTool(
    'ebay_get_ad_groups',
    {
      description:
        'This method retrieves ad groups for the specified campaigns.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        adGroupStatus: string()
          .optional()
          .describe(
            'A comma-separated list of ad group statuses. The results will be filtered to only include the given statuses of the ad group.',
          ),
        campaignId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned identifier of the ad campaign associated with the ad groups being retrieved.',
          ),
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
        'This method adds an ad group to an existing priority strategy campaign that uses manual targeting.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned identifier of the ad campaign to associate with the ad group being created.',
          ),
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
      description:
        'This method retrieves the details of a specified ad group, such as the ad group’s default bid and status.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        adGroupId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the ad group being retrieved.',
          ),
        campaignId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned identifier of the ad campaign associated with the ad group being retrieved.',
          ),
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
        'This method updates the ad group associated with a campaign.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        adGroupId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the ad group that is being updated.',
          ),
        campaignId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned identifier of the ad campaign for which the ad group is being updated.',
          ),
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
        'This method allows sellers to retrieve the suggested bids for input keywords and match type.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        adGroupId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the ad group containing the keywords for which the bid suggestions will be provided.',
          ),
        campaignId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned identifier of the ad campaign associated with the keywords for which bid suggestions will be provided.',
          ),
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
        'This method allows sellers to retrieve a list of keyword ideas to be targeted for Promoted Listings campaigns.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        adGroupId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the ad group for which the keyword suggestions will be provided.',
          ),
        campaignId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned identifier of the ad campaign for which keyword suggestions will be provided.',
          ),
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
