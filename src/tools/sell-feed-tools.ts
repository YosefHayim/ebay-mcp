import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';

import type { EbayClient } from '../ebay/ebay-client.js';

const FEED_API_PATH = '/sell/feed/v1';
const lookBackDaysField = string()
  .optional()
  .describe(
    'The number of previous days in which to search for tasks. Do not use with the date_range parameter.',
  );

function registerOrderTaskTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/sell/feed/resources/order_task/methods/getOrderTasks */
  server.registerTool(
    'ebay_get_order_tasks',
    {
      description:
        'This method returns the details and status for an array of order tasks based on a specified feed_type or schedule_id.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        dateRange: string()
          .optional()
          .describe(
            'The order tasks creation date range. This range is used to filter the results.',
          ),
        feedType: string()
          .optional()
          .describe(
            'The feed type associated with the order tasks being retrieved.',
          ),
        limit: string()
          .optional()
          .describe(
            'The maximum number of order tasks that can be returned on each page of the paginated response.',
          ),
        lookBackDays: lookBackDaysField,
        offset: string()
          .optional()
          .describe(
            'The number of order tasks to skip in the result set before returning the first order in the paginated response.',
          ),
        scheduleId: string()
          .optional()
          .describe(
            'The schedule ID associated with the order tasks being retrieved.',
          ),
      }),
    },
    async function getOrderTasks({
      dateRange,
      feedType,
      limit,
      lookBackDays,
      offset,
      scheduleId,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FEED_API_PATH}/order_task`,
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/feed/resources/order_task/methods/createOrderTask */
  server.registerTool(
    'ebay_create_order_task',
    {
      description:
        'This method creates an order download task with filter criteria for the order report.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        createOrderTaskRequest: looseObject({}).describe(
          'eBay CreateOrderTaskRequest.',
        ),
      }),
    },
    async function createOrderTask({ createOrderTaskRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${FEED_API_PATH}/order_task`,
        tokenKind: 'user',
        document: createOrderTaskRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/feed/resources/order_task/methods/getOrderTask */
  server.registerTool(
    'ebay_get_order_task',
    {
      description:
        'This method retrieves the task details and status of the specified task.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        taskId: string()
          .min(1)
          .describe(
            'This path parameter is the unique identifier of the order task being retrieved.',
          ),
      }),
    },
    async function getOrderTask({ taskId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FEED_API_PATH}/order_task/${encodeURIComponent(taskId)}`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerInventoryTaskTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/feed/resources/inventory_task/methods/getInventoryTasks */
  server.registerTool(
    'ebay_get_inventory_tasks',
    {
      description:
        'This method searches for multiple tasks of a specific feed type, and includes date filters and pagination.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        feedType: string()
          .optional()
          .describe(
            'The feed type associated with the inventory tasks being retrieved.',
          ),
        scheduleId: string().optional().describe('.'),
        lookBackDays: lookBackDaysField,
        dateRange: string()
          .optional()
          .describe(
            'Specifies the range of task creation dates used to filter the results.',
          ),
        limit: string()
          .optional()
          .describe(
            'The maximum number of tasks that can be returned on each page of the paginated response.',
          ),
        offset: string()
          .optional()
          .describe(
            'The number of tasks to skip in the result set before returning the first task in the paginated response.',
          ),
      }),
    },
    async function getInventoryTasks({
      feedType,
      scheduleId,
      lookBackDays,
      dateRange,
      limit,
      offset,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FEED_API_PATH}/inventory_task`,
        tokenKind: 'user',
        query: {
          feed_type: feedType,
          schedule_id: scheduleId,
          look_back_days: lookBackDays,
          date_range: dateRange,
          limit,
          offset,
        },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/feed/resources/inventory_task/methods/createInventoryTask */
  server.registerTool(
    'ebay_create_inventory_task',
    {
      description:
        'This method creates an inventory-related download task for a specified feed type with optional filter criteria.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        createInventoryTaskRequest: looseObject({}).describe(
          'eBay CreateInventoryTaskRequest.',
        ),
      }),
    },
    async function createInventoryTask({ createInventoryTaskRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${FEED_API_PATH}/inventory_task`,
        tokenKind: 'user',
        document: createInventoryTaskRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/feed/resources/inventory_task/methods/getInventoryTask */
  server.registerTool(
    'ebay_get_inventory_task',
    {
      description:
        'This method retrieves the task details and status of the specified inventory-related task.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        taskId: string()
          .min(1)
          .describe(
            'This path parameter is the unique identifier of the inventory task being retrieved.',
          ),
      }),
    },
    async function getInventoryTask({ taskId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FEED_API_PATH}/inventory_task/${encodeURIComponent(taskId)}`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerScheduleTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/sell/feed/resources/schedule/methods/getSchedules */
  server.registerTool(
    'ebay_get_schedules',
    {
      description:
        'This method retrieves an array containing the details and status of all schedules based on the specified feed_type.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        feedType: string().describe(
          'The feed type associated with the schedules being retrieved.',
        ),
        limit: string()
          .optional()
          .describe(
            'The maximum number of schedules that can be returned on each page of the paginated response.',
          ),
        offset: string()
          .optional()
          .describe(
            'The number of schedules to skip in the result set before returning the first schedule in the paginated response.',
          ),
      }),
    },
    async function getSchedules({ feedType, limit, offset }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FEED_API_PATH}/schedule`,
        tokenKind: 'user',
        query: { feed_type: feedType, limit, offset },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/feed/resources/schedule/methods/createSchedule */
  server.registerTool(
    'ebay_create_schedule',
    {
      description:
        'This method creates a schedule, which is a subscription to the specified schedule template.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        createUserScheduleRequest: looseObject({}).describe(
          'eBay CreateUserScheduleRequest.',
        ),
      }),
    },
    async function createSchedule({ createUserScheduleRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${FEED_API_PATH}/schedule`,
        tokenKind: 'user',
        document: createUserScheduleRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/feed/resources/schedule/methods/getSchedule */
  server.registerTool(
    'ebay_get_schedule',
    {
      description:
        'This method retrieves schedule details and status of the specified schedule.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        scheduleId: string()
          .min(1)
          .describe(
            'This path parameter is the unique identifier of the schedule for which to retrieve details.',
          ),
      }),
    },
    async function getSchedule({ scheduleId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FEED_API_PATH}/schedule/${encodeURIComponent(scheduleId)}`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/feed/resources/schedule/methods/updateSchedule */
  server.registerTool(
    'ebay_update_schedule',
    {
      description:
        'This method updates an existing schedule. Specify the schedule to update using the schedule_id path parameter.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        scheduleId: string()
          .min(1)
          .describe(
            'This path parameter is the unique identifier of the schedule being updated.',
          ),
        updateUserScheduleRequest: looseObject({}).describe(
          'eBay UpdateUserScheduleRequest.',
        ),
      }),
    },
    async function updateSchedule({ scheduleId, updateUserScheduleRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'PUT',
        path: `${FEED_API_PATH}/schedule/${encodeURIComponent(scheduleId)}`,
        tokenKind: 'user',
        document: updateUserScheduleRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/feed/resources/schedule/methods/deleteSchedule */
  server.registerTool(
    'ebay_delete_schedule',
    {
      description:
        'This method deletes an existing schedule. Specify the schedule to delete using the schedule_id path parameter.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        scheduleId: string()
          .min(1)
          .describe(
            'This path parameter is the unique identifier of the schedule being deleted.',
          ),
      }),
    },
    async function deleteSchedule({ scheduleId }) {
      const ebayReply = await client.sendRequest({
        method: 'DELETE',
        path: `${FEED_API_PATH}/schedule/${encodeURIComponent(scheduleId)}`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/feed/resources/schedule/methods/getScheduleTemplate */
  server.registerTool(
    'ebay_get_schedule_template',
    {
      description:
        'This method retrieves the details of the specified template.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        scheduleTemplateId: string()
          .min(1)
          .describe(
            'This path parameter is the unique identifier of the schedule template being retrieved.',
          ),
      }),
    },
    async function getScheduleTemplate({ scheduleTemplateId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FEED_API_PATH}/schedule_template/${encodeURIComponent(scheduleTemplateId)}`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/feed/resources/schedule/methods/getScheduleTemplates */
  server.registerTool(
    'ebay_get_schedule_templates',
    {
      description:
        'This method retrieves an array containing the details and status of all schedule templates based on the specified feed_type.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        feedType: string().describe(
          'The feed type of the schedule templates to retrieve.',
        ),
        limit: string()
          .optional()
          .describe(
            'The maximum number of schedule templates that can be returned on each page of the paginated response.',
          ),
        offset: string()
          .optional()
          .describe(
            'The number of schedule templates to skip in the result set before returning the first template in the paginated response.',
          ),
      }),
    },
    async function getScheduleTemplates({ feedType, limit, offset }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FEED_API_PATH}/schedule_template`,
        tokenKind: 'user',
        query: { feed_type: feedType, limit, offset },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/feed/resources/schedule/methods/getLatestResultFile */
  server.registerTool(
    'ebay_get_latest_result_file',
    {
      description:
        'Downloads the latest report made by a schedule into EBAY_DOWNLOAD_FOLDER and returns the saved file path.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
      },
      inputSchema: object({
        scheduleId: string().min(1).describe('The ID of the schedule.'),
      }),
    },
    async function getLatestResultFile({ scheduleId }) {
      const savedFilePath = await client.downloadFile(
        {
          method: 'GET',
          path: `${FEED_API_PATH}/schedule/${encodeURIComponent(scheduleId)}/download_result_file`,
          tokenKind: 'user',
        },
        `${scheduleId}-result`,
      );
      return { content: [{ type: 'text', text: savedFilePath }] };
    },
  );
}

function registerTaskTools(server: McpServer, client: EbayClient): void {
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
        limit: string()
          .optional()
          .describe(
            'The maximum number of tasks that can be returned on each page of the paginated response.',
          ),
        lookBackDays: lookBackDaysField,
        offset: string()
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
        createTaskRequest: looseObject({}).describe('eBay CreateTaskRequest.'),
      }),
    },
    async function createTask({ createTaskRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${FEED_API_PATH}/task`,
        tokenKind: 'user',
        document: createTaskRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerCustomerServiceMetricTaskTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/feed/resources/customer_service_metric_task/methods/getCustomerServiceMetricTasks */
  server.registerTool(
    'ebay_get_customer_service_metric_tasks',
    {
      description:
        'Use this method to return an array of customer service metric tasks.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        dateRange: string()
          .optional()
          .describe('The task creation date range.'),
        feedType: string()
          .optional()
          .describe(
            'The feed type associated with the tasks being retrieved. The only presently supported value is CUSTOMER_SERVICE_METRICS_REPORT.',
          ),
        limit: string()
          .optional()
          .describe(
            'The number of customer service metric tasks to return per page of the result set.',
          ),
        lookBackDays: lookBackDaysField,
        offset: string()
          .optional()
          .describe(
            'The number of customer service metric tasks to skip in the result set before returning the first task in the paginated response.',
          ),
      }),
    },
    async function getCustomerServiceMetricTasks({
      dateRange,
      feedType,
      limit,
      lookBackDays,
      offset,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FEED_API_PATH}/customer_service_metric_task`,
        tokenKind: 'user',
        query: {
          date_range: dateRange,
          feed_type: feedType,
          limit,
          look_back_days: lookBackDays,
          offset,
        },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/feed/resources/customer_service_metric_task/methods/createCustomerServiceMetricTask */
  server.registerTool(
    'ebay_create_customer_service_metric_task',
    {
      description:
        'Use this method to create a customer service metrics download task with filter criteria for the customer service metrics report.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        createServiceMetricsTaskRequest: looseObject({}).describe(
          'eBay CreateServiceMetricsTaskRequest.',
        ),
      }),
    },
    async function createCustomerServiceMetricTask({
      createServiceMetricsTaskRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${FEED_API_PATH}/customer_service_metric_task`,
        tokenKind: 'user',
        document: createServiceMetricsTaskRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/feed/resources/customer_service_metric_task/methods/getCustomerServiceMetricTask */
  server.registerTool(
    'ebay_get_customer_service_metric_task',
    {
      description:
        'Use this method to retrieve customer service metric task details for the specified task.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        taskId: string()
          .min(1)
          .describe(
            'This path parameter is the unique identifier of the customer service metric task being retrieved.',
          ),
      }),
    },
    async function getCustomerServiceMetricTask({ taskId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FEED_API_PATH}/customer_service_metric_task/${encodeURIComponent(taskId)}`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

export function registerSellFeedTools(
  server: McpServer,
  client: EbayClient,
): void {
  registerOrderTaskTools(server, client);
  registerInventoryTaskTools(server, client);
  registerScheduleTools(server, client);
  registerTaskTools(server, client);
  registerCustomerServiceMetricTaskTools(server, client);
}
