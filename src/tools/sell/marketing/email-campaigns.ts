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
      description:
        "This method retrieves a list of email campaigns from a seller's eBay store.",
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
            'This field contains filter criteria for the results returned.',
          ),
        sort: string()
          .optional()
          .describe(
            'The criteria for sorting email campaign results. See ItemSortEnum for sorting options and their enum values.',
          ),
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
        'This method creates a new email campaign. An eBay store owner can create six different types of email campaigns: Welcome, New products & collections, Coupon, Sale event + markdown, Order discount, and Volume pricing.',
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
      description:
        'This method returns the details of a single email campaign specified by the email_campaign_id path parameter.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        emailCampaignId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned identifier of the email campaign being retrieved.',
          ),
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
        'This method lets users update an existing email campaign. Pass the emailCampaignId in the request URL and specify the changes to field values in the request payload.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        emailCampaignId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay assigned identifier for the email campaign being updated.',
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
      description:
        'This method deletes the email campaign specified by the email_campaign_id path parameter.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        emailCampaignId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned identifier for the email campaign being deleted.',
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
        'This method retrieves all available email newsletter audiences for the email campaign type specified by the emailCampaignType path parameter.',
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
      description:
        'This method returns a preview of the email sent by the email campaign indicated by the email_campaign_id path parameter.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        emailCampaignId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay assigned identifier for the email campaign associated with the preview being retrieved.',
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
        "This method returns the seller's email campaign performance report for a time period specified by the startDate and endDate path parameters.",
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
