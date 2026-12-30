import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string, int } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { FEED_API_PATH } from './api-path.js';
import { lookBackDaysField } from './look-back-days-field.js';

export function registerCustomerServiceMetricTaskTools(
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
          .describe(
            'Creation date range in UTC, up to 90 days, such as 2020-03-08T00:00:00.000Z..2020-03-09T00:00:00.000Z. Do not send with lookBackDays; with neither, the last 7 days.',
          ),
        feedType: string()
          .optional()
          .describe(
            'The feed type associated with the tasks being retrieved. The only presently supported value is CUSTOMER_SERVICE_METRICS_REPORT.',
          ),
        limit: int()
          .min(1)
          .max(500)
          .optional()
          .describe(
            'The number of customer service metric tasks to return per page of the result set.',
          ),
        lookBackDays: lookBackDaysField,
        offset: int()
          .min(0)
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
      return createToolReply(ebayReply);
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
          'eBay CreateServiceMetricsTaskRequest. Required: feedType, filterCriteria with evaluationMarketplaceId and customerServiceMetricType (ITEM_NOT_AS_DESCRIBED or ITEM_NOT_RECEIVED). Such as {"feedType": "CUSTOMER_SERVICE_METRICS_REPORT", "schemaVersion": "1.0", "filterCriteria": {"evaluationMarketplaceId": "EBAY_US", "customerServiceMetricType": "ITEM_NOT_RECEIVED"}}.',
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
      return createToolReply(ebayReply);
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
            'The task ID, from ebay_get_customer_service_metric_tasks.',
          ),
      }),
    },
    async function getCustomerServiceMetricTask({ taskId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FEED_API_PATH}/customer_service_metric_task/${encodeURIComponent(taskId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );
}
