import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string, int } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { FEED_API_PATH } from './api-path.js';
import { lookBackDaysField } from './look-back-days-field.js';
import { uploadFilePathField } from '../../upload-file-path-field.js';

export function registerTaskTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/sell/feed/resources/task/methods/getTasks */
  server.registerTool(
    'ebay_get_tasks',
    {
      description:
        'Lists upload and download tasks with their status, including scheduled ones. Send feedType or scheduleId, not both.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        dateRange: string()
          .optional()
          .describe(
            'Creation date range in UTC within the last 90 days, such as 2019-09-08T00:00:00.000Z..2019-09-09T00:00:00.000Z. Do not send with lookBackDays; with neither, the last 7 days.',
          ),
        feedType: string()
          .optional()
          .describe('The feed type associated with the tasks to be returned.'),
        limit: int()
          .min(1)
          .max(500)
          .optional()
          .describe(
            'The maximum number of tasks that can be returned on each page of the paginated response.',
          ),
        lookBackDays: lookBackDaysField,
        offset: int()
          .min(0)
          .optional()
          .describe(
            'The number of tasks to skip in the result set before returning the first task in the paginated response.',
          ),
        scheduleId: string()
          .optional()
          .describe(
            'The unique identifier associated with the tasks being returned.',
          ),
      }),
    },
    async function getTasks({
      dateRange,
      feedType,
      limit,
      lookBackDays,
      offset,
      scheduleId,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FEED_API_PATH}/task`,
        tokenKind: 'user',
        query: {
          date_range: dateRange,
          feed_type: feedType,
          limit,
          look_back_days: lookBackDays,
          offset,
          schedule_id: scheduleId,
        },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/feed/resources/task/methods/createTask */
  server.registerTool(
    'ebay_create_task',
    {
      description:
        "Creates a feed task on the seller's account without filters. The feed type makes it an upload (then use ebay_upload_file) or a download.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        createTaskRequest: looseObject({}).describe(
          'eBay CreateTaskRequest. Required: feedType, schemaVersion. Such as {"feedType": "LMS_ORDER_ACK", "schemaVersion": "<version of the file format>"}.',
        ),
      }),
    },
    async function createTask({ createTaskRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${FEED_API_PATH}/task`,
        tokenKind: 'user',
        document: createTaskRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/feed/resources/task/methods/getTask */
  server.registerTool(
    'ebay_get_task',
    {
      description: 'Returns the status and details of one feed task.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        taskId: string().min(1).describe('The task ID, from ebay_get_tasks.'),
      }),
    },
    async function getTask({ taskId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FEED_API_PATH}/task/${encodeURIComponent(taskId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/feed/resources/task/methods/getInputFile */
  server.registerTool(
    'ebay_get_input_file',
    {
      description:
        'Downloads the file uploaded to a task into EBAY_DOWNLOAD_FOLDER and returns the saved file path.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
      },
      inputSchema: object({
        taskId: string().min(1).describe('The ID of the task.'),
      }),
    },
    async function getInputFile({ taskId }) {
      const savedFilePath = await client.downloadFile(
        {
          method: 'GET',
          path: `${FEED_API_PATH}/task/${encodeURIComponent(taskId)}/download_input_file`,
          tokenKind: 'user',
        },
        `${taskId}-input`,
      );
      return { content: [{ type: 'text', text: savedFilePath }] };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/feed/resources/task/methods/getResultFile */
  server.registerTool(
    'ebay_get_result_file',
    {
      description:
        'Downloads the file a task made into EBAY_DOWNLOAD_FOLDER and returns the saved file path.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
      },
      inputSchema: object({
        taskId: string().min(1).describe('The ID of the task.'),
      }),
    },
    async function getResultFile({ taskId }) {
      const savedFilePath = await client.downloadFile(
        {
          method: 'GET',
          path: `${FEED_API_PATH}/task/${encodeURIComponent(taskId)}/download_result_file`,
          tokenKind: 'user',
        },
        `${taskId}-result`,
      );
      return { content: [{ type: 'text', text: savedFilePath }] };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/feed/resources/task/methods/uploadFile */
  server.registerTool(
    'ebay_upload_file',
    {
      description:
        'Uploads a local feed file to a task created with ebay_create_task.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        taskId: string().min(1).describe('The ID of the task.'),
        filePath: uploadFilePathField,
      }),
    },
    async function uploadFile({ taskId, filePath }) {
      const ebayReply = await client.uploadFile(
        {
          method: 'POST',
          path: `${FEED_API_PATH}/task/${encodeURIComponent(taskId)}/upload_file`,
          tokenKind: 'user',
        },
        {
          filePath,
          formFieldName: 'file',
          // Feed types differ (XML, CSV, zipped), so only the folder is checked.
          uploadLimits: { fileExtensions: null, maxFileBytes: null },
        },
      );
      return createToolReply(ebayReply);
    },
  );
}
