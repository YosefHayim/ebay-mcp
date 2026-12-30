import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string, int } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { FEED_API_PATH } from './api-path.js';
import { lookBackDaysField } from './look-back-days-field.js';

export function registerInventoryTaskTools(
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
        scheduleId: string()
          .optional()
          .describe(
            'Leave this out: eBay has no schedules for inventory reports yet.',
          ),
        lookBackDays: lookBackDaysField,
        dateRange: string()
          .optional()
          .describe(
            'Specifies the range of task creation dates used to filter the results.',
          ),
        limit: int()
          .min(1)
          .max(500)
          .optional()
          .describe(
            'The maximum number of tasks that can be returned on each page of the paginated response.',
          ),
        offset: int()
          .min(0)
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
      return createToolReply(ebayReply);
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
          'eBay CreateInventoryTaskRequest. Required: feedType. Such as {"feedType": "LMS_ACTIVE_INVENTORY_REPORT", "schemaVersion": "1.0"}.',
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
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
    },
  );
}
