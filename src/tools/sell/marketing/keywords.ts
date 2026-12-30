import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string, int } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { MARKETING_API_PATH } from './api-path.js';
import { campaignIdField } from './campaign-id-field.js';

export function registerKeywordTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/keyword/methods/bulkCreateKeyword */
  server.registerTool(
    'ebay_bulk_create_keyword',
    {
      description:
        'Adds many keywords to ad groups of a manual targeting priority strategy campaign. Their bids affect ad spend.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: campaignIdField,
        bulkCreateKeywordRequest: looseObject({}).describe(
          'eBay BulkCreateKeywordRequest, such as {"requests": [{"adGroupId": "123", "keywordText": "red shoes", "matchType": "BROAD", "bid": {"currency": "USD", "value": "0.50"}}]}.',
        ),
      }),
    },
    async function bulkCreateKeyword({ campaignId, bulkCreateKeywordRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/bulk_create_keyword`,
        tokenKind: 'user',
        document: bulkCreateKeywordRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/keyword/methods/bulkUpdateKeyword */
  server.registerTool(
    'ebay_bulk_update_keyword',
    {
      description:
        'Changes the bids and statuses of many keywords in a live priority strategy campaign.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: campaignIdField,
        bulkUpdateKeywordRequest: looseObject({}).describe(
          'eBay BulkUpdateKeywordRequest, such as {"requests": [{"keywordId": "123", "bid": {"currency": "USD", "value": "0.60"}}]}.',
        ),
      }),
    },
    async function bulkUpdateKeyword({ campaignId, bulkUpdateKeywordRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/bulk_update_keyword`,
        tokenKind: 'user',
        document: bulkUpdateKeywordRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/keyword/methods/getKeywords */
  server.registerTool(
    'ebay_get_keywords',
    {
      description:
        'Lists the keywords of a cost-per-click (CPC) priority strategy campaign.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        adGroupIds: string()
          .optional()
          .describe(
            'Comma-separated ad group IDs, from ebay_get_ad_groups. Leave out for all keywords of the campaign.',
          ),
        campaignId: campaignIdField,
        keywordStatus: string()
          .optional()
          .describe(
            'A comma-separated list of keyword statuses. The results will be filtered to only include the given statuses of the keyword.',
          ),
        limit: int()
          .min(1)
          .max(500)
          .optional()
          .describe(
            'Specifies the maximum number of results to return on a page in the paginated response.',
          ),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'Specifies the number of results to skip in the result set before returning the first report in the paginated response.',
          ),
      }),
    },
    async function getKeywords({
      adGroupIds,
      campaignId,
      keywordStatus,
      limit,
      offset,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/keyword`,
        tokenKind: 'user',
        query: {
          ad_group_ids: adGroupIds,
          keyword_status: keywordStatus,
          limit,
          offset,
        },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/keyword/methods/createKeyword */
  server.registerTool(
    'ebay_create_keyword',
    {
      description:
        'Adds one keyword to a manual targeting priority strategy campaign. Get ideas from ebay_suggest_keywords.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: campaignIdField,
        createKeywordRequest: looseObject({}).describe(
          'eBay CreateKeywordRequest, such as {"adGroupId": "123", "keywordText": "red shoes", "matchType": "BROAD", "bid": {"currency": "USD", "value": "0.50"}}.',
        ),
      }),
    },
    async function createKeyword({ campaignId, createKeywordRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/keyword`,
        tokenKind: 'user',
        document: createKeywordRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/keyword/methods/getKeyword */
  server.registerTool(
    'ebay_get_keyword',
    {
      description:
        'Returns one keyword of a cost-per-click (CPC) priority strategy campaign.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        campaignId: campaignIdField,
        keywordId: string()
          .min(1)
          .describe('The keyword ID, from ebay_get_keywords.'),
      }),
    },
    async function getKeyword({ campaignId, keywordId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/keyword/${encodeURIComponent(keywordId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/keyword/methods/updateKeyword */
  server.registerTool(
    'ebay_update_keyword',
    {
      description:
        'Changes one keyword in a live priority strategy campaign, such as its bid.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        campaignId: campaignIdField,
        keywordId: string()
          .min(1)
          .describe('The ID of the keyword to change, from ebay_get_keywords.'),
        updateKeywordRequest: looseObject({}).describe(
          'eBay UpdateKeywordRequest, such as {"bid": {"currency": "USD", "value": "0.60"}}.',
        ),
      }),
    },
    async function updateKeyword({
      campaignId,
      keywordId,
      updateKeywordRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'PUT',
        path: `${MARKETING_API_PATH}/ad_campaign/${encodeURIComponent(campaignId)}/keyword/${encodeURIComponent(keywordId)}`,
        tokenKind: 'user',
        document: updateKeywordRequest,
      });
      return createToolReply(ebayReply);
    },
  );
}

export function registerNegativeKeywordTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/negative_keyword/methods/bulkCreateNegativeKeyword */
  server.registerTool(
    'ebay_bulk_create_negative_keyword',
    {
      description:
        'Adds many negative keywords to ad groups in manual targeting priority strategy campaigns.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        bulkCreateNegativeKeywordRequest: looseObject({}).describe(
          'eBay BulkCreateNegativeKeywordRequest. Required per keyword: campaignId, adGroupId, negativeKeywordText, negativeKeywordMatchType. Such as {"requests": [{"campaignId": "123", "adGroupId": "456", "negativeKeywordText": "used", "negativeKeywordMatchType": "EXACT"}]}.',
        ),
      }),
    },
    async function bulkCreateNegativeKeyword({
      bulkCreateNegativeKeywordRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/bulk_create_negative_keyword`,
        tokenKind: 'user',
        document: bulkCreateNegativeKeywordRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/negative_keyword/methods/bulkUpdateNegativeKeyword */
  server.registerTool(
    'ebay_bulk_update_negative_keyword',
    {
      description:
        'Changes the statuses of many negative keywords. ARCHIVED cannot be undone.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        bulkUpdateNegativeKeywordRequest: looseObject({}).describe(
          'eBay BulkUpdateNegativeKeywordRequest. Required per keyword: negativeKeywordId, negativeKeywordStatus. ARCHIVED cannot be undone. Such as {"requests": [{"negativeKeywordId": "123", "negativeKeywordStatus": "ARCHIVED"}]}.',
        ),
      }),
    },
    async function bulkUpdateNegativeKeyword({
      bulkUpdateNegativeKeywordRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/bulk_update_negative_keyword`,
        tokenKind: 'user',
        document: bulkUpdateNegativeKeywordRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/negative_keyword/methods/getNegativeKeywords */
  server.registerTool(
    'ebay_get_negative_keywords',
    {
      description:
        'Lists negative keywords of cost-per-click (CPC) priority strategy campaigns.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        adGroupIds: string()
          .optional()
          .describe(
            'Comma-separated ad group IDs, from ebay_get_ad_groups. Required to include negative keywords set on ad groups.',
          ),
        campaignIds: string()
          .optional()
          .describe(
            'One campaign ID, from ebay_get_campaigns. Only one is supported per request.',
          ),
        limit: int()
          .min(1)
          .optional()
          .describe(
            'The number of results, from the current result set, to be returned in a single page.',
          ),
        negativeKeywordStatus: string()
          .optional()
          .describe('A comma-separated list of negative keyword statuses.'),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'The number of results that will be skipped in the result set.',
          ),
      }),
    },
    async function getNegativeKeywords({
      adGroupIds,
      campaignIds,
      limit,
      negativeKeywordStatus,
      offset,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/negative_keyword`,
        tokenKind: 'user',
        query: {
          ad_group_ids: adGroupIds,
          campaign_ids: campaignIds,
          limit,
          negative_keyword_status: negativeKeywordStatus,
          offset,
        },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/negative_keyword/methods/createNegativeKeyword */
  server.registerTool(
    'ebay_create_negative_keyword',
    {
      description:
        'Adds one negative keyword to an ad group in a manual targeting priority strategy campaign.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        createNegativeKeywordRequest: looseObject({}).describe(
          'eBay CreateNegativeKeywordRequest. Required: campaignId, adGroupId, negativeKeywordText, negativeKeywordMatchType. Such as {"campaignId": "123", "adGroupId": "456", "negativeKeywordText": "used", "negativeKeywordMatchType": "EXACT"}.',
        ),
      }),
    },
    async function createNegativeKeyword({ createNegativeKeywordRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/negative_keyword`,
        tokenKind: 'user',
        document: createNegativeKeywordRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/negative_keyword/methods/getNegativeKeyword */
  server.registerTool(
    'ebay_get_negative_keyword',
    {
      description: 'Returns one negative keyword by its ID.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        negativeKeywordId: string()
          .min(1)
          .describe(
            'The negative keyword ID, from ebay_get_negative_keywords.',
          ),
      }),
    },
    async function getNegativeKeyword({ negativeKeywordId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/negative_keyword/${encodeURIComponent(negativeKeywordId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/negative_keyword/methods/updateNegativeKeyword */
  server.registerTool(
    'ebay_update_negative_keyword',
    {
      description:
        'Changes the status of one negative keyword. ARCHIVED cannot be undone.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        negativeKeywordId: string()
          .min(1)
          .describe(
            'The ID of the negative keyword to change, from ebay_get_negative_keywords.',
          ),
        updateNegativeKeywordRequest: looseObject({}).describe(
          'eBay UpdateNegativeKeywordRequest. Required: negativeKeywordStatus. ARCHIVED cannot be undone. Such as {"negativeKeywordStatus": "ARCHIVED"}.',
        ),
      }),
    },
    async function updateNegativeKeyword({
      negativeKeywordId,
      updateNegativeKeywordRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'PUT',
        path: `${MARKETING_API_PATH}/negative_keyword/${encodeURIComponent(negativeKeywordId)}`,
        tokenKind: 'user',
        document: updateNegativeKeywordRequest,
      });
      return createToolReply(ebayReply);
    },
  );
}
