import type { McpServer } from '@modelcontextprotocol/server';
import { enum as choice, looseObject, object, string } from 'zod';

import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';

export function registerTradingNotificationTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetNotificationPreferences.html */
  server.registerTool(
    'ebay_get_notification_preferences',
    {
      description:
        'Returns the Platform Notification settings of the app, the user, or their events. Uses the Trading call GetNotificationPreferences.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        preferenceLevel: choice([
          'Application',
          'User',
          'UserData',
          'Event',
        ]).describe('Which settings to return.'),
      }),
    },
    async function getNotificationPreferences({ preferenceLevel }) {
      const tradingReply = await client.sendTradingCall(
        'GetNotificationPreferences',
        { PreferenceLevel: preferenceLevel },
      );
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/SetNotificationPreferences.html */
  server.registerTool(
    'ebay_set_notification_preferences',
    {
      description:
        'Changes where eBay sends Platform Notifications and which events it sends. It can stop notifications a live system depends on, so ask the seller first. Uses the Trading call SetNotificationPreferences.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        applicationDeliveryPreferences: looseObject({})
          .optional()
          .describe(
            'App settings: ApplicationURL, ApplicationEnable, AlertEmail, AlertEnable, DeviceType, DeliveryURLDetails. Example: {"ApplicationURL": "https://example.com/ebay", "ApplicationEnable": "Enable"}.',
          ),
        userDeliveryPreferences: looseObject({})
          .optional()
          .describe(
            'Events to turn on or off. Example: {"NotificationEnable": [{"EventType": "ItemSold", "EventEnable": "Enable"}]}.',
          ),
        moreFields: looseObject({})
          .optional()
          .describe(
            'Other eBay fields: UserData, EventProperty, or DeliveryURLName.',
          ),
      }),
    },
    async function setNotificationPreferences({
      applicationDeliveryPreferences,
      userDeliveryPreferences,
      moreFields,
    }) {
      const tradingReply = await client.sendTradingCall(
        'SetNotificationPreferences',
        {
          ...moreFields,
          ApplicationDeliveryPreferences: applicationDeliveryPreferences,
          UserDeliveryPreferenceArray: userDeliveryPreferences,
        },
      );
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetNotificationsUsage.html */
  server.registerTool(
    'ebay_get_notifications_usage',
    {
      description:
        'Returns delivery details of Platform Notifications for one item, for troubleshooting. Up to 50 calls an hour. Uses the Trading call GetNotificationsUsage.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        itemId: string().min(1).describe('The eBay item ID to look up.'),
        startTime: string()
          .optional()
          .describe('Start time, in ISO 8601. The default is 24 hours ago.'),
        endTime: string()
          .optional()
          .describe('End time, in ISO 8601. The default is now.'),
      }),
    },
    async function getNotificationsUsage({ itemId, startTime, endTime }) {
      const tradingReply = await client.sendTradingCall(
        'GetNotificationsUsage',
        { ItemID: itemId, StartTime: startTime, EndTime: endTime },
      );
      return createToolReply(tradingReply);
    },
  );
}
