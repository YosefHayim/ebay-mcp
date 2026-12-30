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
        'Lists order report tasks with their status. Send feedType or scheduleId, not both.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        dateRange: string()
          .optional()
          .describe(
            'Creation date range in UTC within the last 90 days, such as 2019-09-08T00:00:00.000Z..2019-09-09T00:00:00.000Z. Do not send with lookBackDays; with neither, the last 7 days.',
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
        'Starts an order report download task. Without a creation date range it covers the last 10 days.',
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
      description: 'Returns the status and details of one order report task.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        taskId: string()
          .min(1)
          .describe('The task ID, from ebay_get_order_tasks.'),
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
