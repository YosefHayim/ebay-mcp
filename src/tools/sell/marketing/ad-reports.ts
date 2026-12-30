import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string, int } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { MARKETING_API_PATH } from './api-path.js';

export function registerAdReportTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad_report/methods/getReport */
  server.registerTool(
    'ebay_get_report',
    {
      description:
        'Downloads a Promoted Listings report into EBAY_DOWNLOAD_FOLDER and returns the saved file path.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
      },
      inputSchema: object({
        reportId: string()
          .min(1)
          .describe('The ID of the report, from ebay_get_report_task.'),
      }),
    },
    async function getReport({ reportId }) {
      const savedFilePath = await client.downloadFile(
        {
          method: 'GET',
          path: `${MARKETING_API_PATH}/ad_report/${encodeURIComponent(reportId)}`,
          tokenKind: 'user',
        },
        `${reportId}.tsv`,
      );
      return { content: [{ type: 'text', text: savedFilePath }] };
    },
  );
}

export function registerAdReportMetadataTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad_report_metadata/methods/getReportMetadata */
  server.registerTool(
    'ebay_get_report_metadata',
    {
      description:
        'Returns the dimensions and metrics each Promoted Listings report type offers. Read it before ebay_create_report_task.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        fundingModel: string()
          .optional()
          .describe(
            'Show only one funding model, such as COST_PER_SALE or COST_PER_CLICK. Leave out for no restriction.',
          ),
        channel: string()
          .optional()
          .describe(
            'Show only one channel. Applies only when the funding model is COST_PER_CLICK.',
          ),
      }),
    },
    async function getReportMetadata({ fundingModel, channel }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/ad_report_metadata`,
        tokenKind: 'application',
        query: { funding_model: fundingModel, channel },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad_report_metadata/methods/getReportMetadataForReportType */
  server.registerTool(
    'ebay_get_report_metadata_for_report_type',
    {
      description:
        'Returns the dimensions and metrics of one Promoted Listings report type.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        reportType: string()
          .min(1)
          .describe('The report type, such as CAMPAIGN_PERFORMANCE_REPORT.'),
        fundingModel: string()
          .optional()
          .describe(
            'The funding model, such as COST_PER_SALE or COST_PER_CLICK. It must be compatible with reportType.',
          ),
        channel: string()
          .optional()
          .describe(
            'The ad channel, compatible with reportType. Applies only when fundingModel is COST_PER_CLICK.',
          ),
      }),
    },
    async function getReportMetadataForReportType({
      reportType,
      fundingModel,
      channel,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/ad_report_metadata/${encodeURIComponent(reportType)}`,
        tokenKind: 'application',
        query: { funding_model: fundingModel, channel },
      });
      return createToolReply(ebayReply);
    },
  );
}

export function registerAdReportTaskTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad_report_task/methods/getReportTasks */
  server.registerTool(
    'ebay_get_report_tasks',
    {
      description:
        "Lists the seller's Promoted Listings report tasks and their status.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        limit: int()
          .min(1)
          .max(500)
          .optional()
          .describe(
            'Specifies the maximum number of report tasks to return on a page in the paginated response.',
          ),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'Specifies the number of report tasks to skip in the result set before returning the first report in the paginated response.',
          ),
        reportTaskStatuses: string()
          .optional()
          .describe('Return only tasks in these statuses, comma separated.'),
      }),
    },
    async function getReportTasks({ limit, offset, reportTaskStatuses }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/ad_report_task`,
        tokenKind: 'user',
        query: { limit, offset, report_task_statuses: reportTaskStatuses },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad_report_task/methods/createReportTask */
  server.registerTool(
    'ebay_create_report_task',
    {
      description:
        'Starts generating a Promoted Listings report. It takes time: check it with ebay_get_report_task, then download with ebay_get_report.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        createReportTaskRequest: looseObject({}).describe(
          'eBay CreateReportTask. Keys vary by report type, see ebay_get_report_metadata_for_report_type. Such as {"reportType": "CAMPAIGN_PERFORMANCE_REPORT", "reportFormat": "TSV_GZIP", "marketplaceId": "EBAY_US", "dateFrom": "2026-11-01T00:00:00.000Z", "dateTo": "2026-11-30T00:00:00.000Z", "campaignIds": ["123"], "dimensions": [{"dimensionKey": "campaign_id"}, {"dimensionKey": "listing_id"}], "metricKeys": ["impressions", "clicks"]}.',
        ),
      }),
    },
    async function createReportTask({ createReportTaskRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/ad_report_task`,
        tokenKind: 'user',
        document: createReportTaskRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad_report_task/methods/getReportTask */
  server.registerTool(
    'ebay_get_report_task',
    {
      description:
        'Returns one report task, with its criteria and status. Limit: 200 report and report task calls per hour.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        reportTaskId: string()
          .min(1)
          .describe('The report task ID, from ebay_get_report_tasks.'),
      }),
    },
    async function getReportTask({ reportTaskId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/ad_report_task/${encodeURIComponent(reportTaskId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/ad_report_task/methods/deleteReportTask */
  server.registerTool(
    'ebay_delete_report_task',
    {
      description: 'Deletes one report task and every report it generated.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        reportTaskId: string()
          .min(1)
          .describe(
            'The ID of the report task to delete, from ebay_get_report_tasks.',
          ),
      }),
    },
    async function deleteReportTask({ reportTaskId }) {
      const ebayReply = await client.sendRequest({
        method: 'DELETE',
        path: `${MARKETING_API_PATH}/ad_report_task/${encodeURIComponent(reportTaskId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );
}
