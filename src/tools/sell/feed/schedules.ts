import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string, int } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { FEED_API_PATH } from './api-path.js';

export function registerScheduleTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/feed/resources/schedule/methods/getSchedules */
  server.registerTool(
    'ebay_get_schedules',
    {
      description:
        'This method retrieves an array containing the details and status of all schedules based on the specified feed_type.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        feedType: string()
          .min(1)
          .describe(
            'The feed type associated with the schedules being retrieved.',
          ),
        limit: int()
          .min(1)
          .max(500)
          .optional()
          .describe(
            'The maximum number of schedules that can be returned on each page of the paginated response.',
          ),
        offset: int()
          .min(0)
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
      return createToolReply(ebayReply);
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
          'eBay CreateUserScheduleRequest. Required: feedType, scheduleTemplateId, plus what the template requires (see ebay_get_schedule_template). Such as {"feedType": "LMS_ORDER_REPORT", "scheduleTemplateId": "<template ID>"}.',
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
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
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
          'eBay UpdateUserScheduleRequest. Include every field the schedule template requires (see ebay_get_schedule_template). Such as {"scheduleName": "Daily orders", "preferredTriggerHour": "11Z"}.',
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
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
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
        feedType: string()
          .min(1)
          .describe('The feed type of the schedule templates to retrieve.'),
        limit: int()
          .min(1)
          .max(500)
          .optional()
          .describe(
            'The maximum number of schedule templates that can be returned on each page of the paginated response.',
          ),
        offset: int()
          .min(0)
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
      return createToolReply(ebayReply);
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
