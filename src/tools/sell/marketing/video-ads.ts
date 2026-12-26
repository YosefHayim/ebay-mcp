import type { McpServer } from '@modelcontextprotocol/server';
import { array, boolean, object, string } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { MARKETING_API_PATH } from './request-parts.js';

const campaignIdField = string()
  .min(1)
  .describe('The ad campaign ID, from ebay_get_campaigns.');

const listingIdField = string()
  .min(1)
  .describe('The eBay listing ID, such as 110123456789.');

const videoAdsPreferencesField = object({
  videoAdsEnabled: boolean().describe(
    'true shows video ads for the listing in this campaign, false stops them.',
  ),
}).describe('The video ad settings of the listing.');

export function registerVideoAdTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad/methods/upsertVideoAdsPreferences */
  server.registerTool(
    'ebay_upsert_video_ads_preferences',
    {
      description:
        'Turns video ads on or off for one listing in a cost-per-click (CPC) campaign. An ad shows only when the listing has an approved video.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: campaignIdField,
        listingId: listingIdField,
        videoAdsPreferences: videoAdsPreferencesField,
      }),
    },
    async function upsertVideoAdsPreferences({
      campaignId,
      listingId,
      videoAdsPreferences,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'PUT',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/upsert_video_ads_preferences`,
        tokenKind: 'user',
        document: { listingId, videoAdsPreferences },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad/methods/bulkUpsertVideoAdsPreferences */
  server.registerTool(
    'ebay_bulk_upsert_video_ads_preferences',
    {
      description:
        'Turns video ads on or off for up to 500 listings in one cost-per-click (CPC) campaign. An ad shows only when its listing has an approved video.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: campaignIdField,
        requests: array(
          object({
            listingId: listingIdField,
            videoAdsPreferences: videoAdsPreferencesField,
          }),
        )
          .min(1)
          .max(500)
          .describe('The listings and their video ad settings.'),
      }),
    },
    async function bulkUpsertVideoAdsPreferences({ campaignId, requests }) {
      const ebayReply = await client.sendRequest({
        method: 'PUT',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/bulk_upsert_video_ads_preferences`,
        tokenKind: 'user',
        document: { requests },
      });
      return createToolReply(ebayReply);
    },
  );
}
