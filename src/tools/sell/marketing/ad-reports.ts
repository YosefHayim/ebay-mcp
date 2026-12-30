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
        'This call retrieves information that details the fields used in each of the Promoted Listings reports.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        fundingModel: string()
          .optional()
          .describe(
            'This query parameter is used only if the user wants to see report metadata for a specific funding model.',
          ),
        channel: string()
          .optional()
          .describe(
            'This query parameter is used only if the user wants to see COST_PER_CLICK report metadata for a specific channel.',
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
        'This call retrieves metadata that details the fields used by a specific Promoted Listings report type.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        reportType: string()
          .min(1)
          .describe(
            'This path parameter specifies the name of the report type whose metadata you want to retrieve.',
          ),
        fundingModel: string()
          .optional()
          .describe(
            'The funding model used in the report. The funding model must be compatible with the report type specified in the path parameter.',
          ),
        channel: string()
          .optional()
          .describe(
            'The channel used in the report. The channel must be compatible with the report type specified in the path parameter.',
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
        'This method returns information on all the existing report tasks related to a seller.',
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
          .describe(
            'This query parameter filters the returned report tasks by their status.',
          ),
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
        'This method creates a report task, which generates a Promoted Listings report based on the values specified in the call.',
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
        'This call returns the details of a specific Promoted Listings report task, as specified by the report_task_id path parameter.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        reportTaskId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the report task being retrieved.',
          ),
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
      description:
        'This call deletes the report task specified by the report_task_id path parameter.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        reportTaskId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the report task being deleted.',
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
