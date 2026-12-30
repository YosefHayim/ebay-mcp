import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string, int } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { MARKETING_API_PATH } from './api-path.js';

export function registerKeywordTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/keyword/methods/bulkCreateKeyword */
  server.registerTool(
    'ebay_bulk_create_keyword',
    {
      description:
        'This method adds keywords, in bulk, to an existing priority strategy ad group in a campaign that uses manual targeting.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned identifier of the ad campaign for which a set of keywords is being created.',
          ),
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
        'This method updates the bids and statuses of keywords, in bulk, for an existing priority strategy campaign.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned identifier of the ad campaign for which a set of keywords is being updated.',
          ),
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
        'This method can be used to retrieve all of the keywords for ad groups in priority strategy campaigns that use the Cost Per Click (CPC) funding model.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        adGroupIds: string()
          .optional()
          .describe(
            'A comma-separated list of ad group IDs. This query parameter is used if the seller wants to retrieve keywords from one or more specific ad groups.',
          ),
        campaignId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned identifier of the ad campaign associated with the keyword(s) being retrieved.',
          ),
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
        'This method creates keywords using a specified campaign ID for an existing priority strategy campaign that uses manual targeting.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        campaignId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned identifier of the ad campaign for which a keyword is being created.',
          ),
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
        'This method retrieves details on a specific keyword from an ad group within a priority strategy campaign that uses the Cost Per Click (CPC) funding model.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        campaignId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned identifier of the ad campaign associated with the keyword being retrieved.',
          ),
        keywordId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the keyword being retrieved.',
          ),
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
        'This method updates keywords using a campaign ID and keyword ID for an existing priority strategy campaign.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        campaignId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned identifier of the ad campaign associated with the keyword being updated.',
          ),
        keywordId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the keyword being updated.',
          ),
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
        'This method adds negative keywords, in bulk, to an existing ad group in a priority strategy campaign that uses manual targeting.',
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
        'This method updates the statuses of existing negative keywords, in bulk.',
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
        'This method can be used to retrieve all of the negative keywords for ad groups in priority strategy campaigns that use the Cost Per Click (CPC) funding model.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        adGroupIds: string()
          .optional()
          .describe(
            'A comma-separated list of ad group IDs. This query parameter is used if the seller wants to retrieve the negative keywords from one or more specific ad groups.',
          ),
        campaignIds: string()
          .optional()
          .describe(
            'This path parameter specifies the unique eBay-assigned identifier of the ad campaign associated with the negative keywords being retrieved.',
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
        'This method adds a negative keyword to an existing ad group in a priority strategy campaign that uses manual targeting.',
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
      description:
        'This method retrieves details on a specific negative keyword.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        negativeKeywordId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier for the negative keyword being retrieved.',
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
        'This method updates the status of an existing negative keyword.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        negativeKeywordId: string()
          .min(1)
          .describe(
            'The unique identifier for the negative keyword. This value is returned in the Location response header from the createNegativeKeyword method.',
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
