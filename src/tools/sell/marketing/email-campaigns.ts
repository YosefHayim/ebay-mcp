import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string, int } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { MARKETING_API_PATH } from './api-path.js';

export function registerEmailCampaignTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/email_campaign/methods/getEmailCampaigns */
  server.registerTool(
    'ebay_get_email_campaigns',
    {
      description: "Lists the email campaigns of the seller's eBay store.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        limit: int()
          .min(1)
          .max(200)
          .optional()
          .describe(
            'The maximum number of email campaigns returned in a page. Min value: 1 Max value: 200.',
          ),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'The number of results to skip in a pagination query. This value cannot be less than zero.',
          ),
        q: string()
          .optional()
          .describe(
            'Filter by campaign type, status and marketplace. At least one campaign type is required. Example: campaignType:WELCOME,ITEM_SHOWCASE',
          ),
        sort: string()
          .optional()
          .describe('Sort order of the campaigns. NEWLY_LISTED when left out.'),
      }),
    },
    async function getEmailCampaigns({ limit, offset, q, sort }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/email_campaign`,
        tokenKind: 'user',
        query: { limit, offset, q, sort },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/email_campaign/methods/createEmailCampaign */
  server.registerTool(
    'ebay_create_email_campaign',
    {
      description:
        "Creates an email campaign for the seller's eBay store: welcome, new products, coupon, sale event, order discount or volume pricing.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        createEmailCampaignRequest: looseObject({}).describe(
          'eBay CreateEmailCampaignRequest. Required: emailCampaignType, audienceCodes (from ebay_get_audiences), itemSelectMode, subject, personalizedMessage; some types need more. Such as {"emailCampaignType": "WELCOME", "audienceCodes": ["<code>"], "itemSelectMode": "AUTO", "subject": "Welcome", "personalizedMessage": "Thanks for subscribing"}.',
        ),
      }),
    },
    async function createEmailCampaign({ createEmailCampaignRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/email_campaign`,
        tokenKind: 'user',
        document: createEmailCampaignRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/email_campaign/methods/getEmailCampaign */
  server.registerTool(
    'ebay_get_email_campaign',
    {
      description: 'Returns the details of one email campaign.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        emailCampaignId: string()
          .min(1)
          .describe('The email campaign ID, from ebay_get_email_campaigns.'),
      }),
    },
    async function getEmailCampaign({ emailCampaignId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/email_campaign/${encodeURIComponent(emailCampaignId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/email_campaign/methods/updateEmailCampaign */
  server.registerTool(
    'ebay_update_email_campaign',
    {
      description:
        "Changes a live email campaign's custom fields. Fixed values such as its type cannot change.",
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        emailCampaignId: string()
          .min(1)
          .describe(
            'The ID of the campaign to change, from ebay_get_email_campaigns.',
          ),
        updateCampaignRequest: looseObject({}).describe(
          'eBay UpdateCampaignRequest. Required: audienceCodes (send all of them). emailCampaignType cannot change. Such as {"audienceCodes": ["<code>"], "subject": "New arrivals"}.',
        ),
      }),
    },
    async function updateEmailCampaign({
      emailCampaignId,
      updateCampaignRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'PUT',
        path: `${MARKETING_API_PATH}/email_campaign/${encodeURIComponent(emailCampaignId)}`,
        tokenKind: 'user',
        document: updateCampaignRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/email_campaign/methods/deleteEmailCampaign */
  server.registerTool(
    'ebay_delete_email_campaign',
    {
      description: "Deletes one email campaign from the seller's account.",
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        emailCampaignId: string()
          .min(1)
          .describe(
            'The ID of the campaign to delete, from ebay_get_email_campaigns.',
          ),
      }),
    },
    async function deleteEmailCampaign({ emailCampaignId }) {
      const ebayReply = await client.sendRequest({
        method: 'DELETE',
        path: `${MARKETING_API_PATH}/email_campaign/${encodeURIComponent(emailCampaignId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/email_campaign/methods/getAudiences */
  server.registerTool(
    'ebay_get_audiences',
    {
      description:
        'Lists the newsletter audiences for one email campaign type. Their codes are needed to create a campaign.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        emailCampaignType: string()
          .min(1)
          .describe(
            'The email campaign type to search against. See CampaignTypeEnum for the full list of available email campaign types and associated enum values.',
          ),
        limit: int()
          .min(1)
          .max(200)
          .optional()
          .describe(
            'The maximum number of audience groups returned per page in the results set.',
          ),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'The number of results to skip in a pagination query. This value cannot be less than 0.',
          ),
      }),
    },
    async function getAudiences({ emailCampaignType, limit, offset }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/email_campaign/audience`,
        tokenKind: 'user',
        query: { emailCampaignType, limit, offset },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/email_campaign/methods/getEmailPreview */
  server.registerTool(
    'ebay_get_email_preview',
    {
      description: 'Returns a preview of the email an email campaign sends.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        emailCampaignId: string()
          .min(1)
          .describe(
            'The ID of the campaign to preview, from ebay_get_email_campaigns.',
          ),
      }),
    },
    async function getEmailPreview({ emailCampaignId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/email_campaign/${encodeURIComponent(emailCampaignId)}/email_preview`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/email_campaign/methods/getEmailReport */
  server.registerTool(
    'ebay_get_email_report',
    {
      description:
        'Returns email campaign results, such as opens and clicks, between startDate and endDate. The range is at most one year.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        endDate: string()
          .min(1)
          .describe(
            'The end date for the report, given in UTC format. The maximum date range for a report retrieved by this method is one year.',
          ),
        startDate: string()
          .min(1)
          .describe(
            'The start date for the report, given in UTC format. The maximum date range for a report retrieved by this method is one year.',
          ),
      }),
    },
    async function getEmailReport({ endDate, startDate }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/email_campaign/report`,
        tokenKind: 'user',
        query: { endDate, startDate },
      });
      return createToolReply(ebayReply);
    },
  );
}
