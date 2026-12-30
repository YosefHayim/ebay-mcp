import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string, int } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { FEED_API_PATH } from './api-path.js';
import { lookBackDaysField } from './look-back-days-field.js';

export function registerOrderTaskTools(
  server: McpServer,
  client: EbayClient,
): void {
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
        limit: int()
          .min(1)
          .max(500)
          .optional()
          .describe(
            'The maximum number of order tasks that can be returned on each page of the paginated response.',
          ),
        lookBackDays: lookBackDaysField,
        offset: int()
          .min(0)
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
      return createToolReply(ebayReply);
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
          'eBay CreateOrderTaskRequest. Required: feedType, schemaVersion (1113 or higher, odd numbers), filterCriteria. Such as {"feedType": "LMS_ORDER_REPORT", "schemaVersion": "1113", "filterCriteria": {"creationDateRange": {"from": "2026-01-01T00:00:00.000Z"}}}.',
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
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
    },
  );
}
