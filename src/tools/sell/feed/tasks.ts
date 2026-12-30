import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string, int } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { FEED_API_PATH } from './api-path.js';
import { lookBackDaysField } from './look-back-days-field.js';

export function registerTaskTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/sell/feed/resources/task/methods/getTasks */
  server.registerTool(
    'ebay_get_tasks',
    {
      description:
        'This method returns the details and status for an array of tasks based on a specified feed_type or schedule_id.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        dateRange: string()
          .optional()
          .describe(
            'Specifies the range of task creation dates used to filter the results.',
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
        'This method creates an upload task or a download task without filter criteria.',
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
      description:
        'This method retrieves the details and status of the specified task.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        taskId: string()
          .min(1)
          .describe(
            'This path parameter is the unique identifier of the task being retrieved.',
          ),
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
        filePath: string()
          .min(1)
          .describe(
            'The path of the local file to upload. It must be inside a folder listed in EBAY_MCP_MEDIA_DIRS.',
          ),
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
