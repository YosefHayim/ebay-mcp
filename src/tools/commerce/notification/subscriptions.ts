import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string, int } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { NOTIFICATION_API_PATH } from './api-path.js';
import { continuationTokenField } from './continuation-token-field.js';

export function registerSubscriptionTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/commerce/notification/resources/subscription/methods/getSubscriptions */
  server.registerTool(
    'ebay_get_subscriptions',
    {
      description: "Lists your application's notification subscriptions.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        continuationToken: continuationTokenField,
        limit: int()
          .min(1)
          .max(100)
          .optional()
          .describe(
            'The maximum number of subscriptions to return per page from the result set.',
          ),
      }),
    },
    async function getSubscriptions({ continuationToken, limit }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${NOTIFICATION_API_PATH}/subscription`,
        tokenKind: 'user',
        query: { continuation_token: continuationToken, limit },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/notification/resources/subscription/methods/createSubscription */
  server.registerTool(
    'ebay_create_subscription',
    {
      description:
        'Subscribes your application to a notification topic and schema version, sent to a destination.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        createSubscriptionRequest: looseObject({}).describe(
          'eBay CreateSubscriptionRequest, such as {"topicId": "<ID from ebay_get_topics>", "destinationId": "<destination ID>", "status": "ENABLED", "payload": {"format": "JSON", "deliveryProtocol": "HTTPS", "schemaVersion": "1.0"}}.',
        ),
      }),
    },
    async function createSubscription({ createSubscriptionRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${NOTIFICATION_API_PATH}/subscription`,
        tokenKind: 'user',
        document: createSubscriptionRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/notification/resources/subscription/methods/createSubscriptionFilter */
  server.registerTool(
    'ebay_create_subscription_filter',
    {
      description:
        'Adds a filter to a subscription, so only matching notifications are sent.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        subscriptionId: string()
          .min(1)
          .describe(
            'The unique identifier of the subscription for which a filter will be created.',
          ),
        createSubscriptionFilterRequest: looseObject({}).describe(
          'eBay CreateSubscriptionFilterRequest. Required: filterSchema, a JSON Schema (2020-12 or later) for the notification payload. Such as {"filterSchema": {"type": "object", "properties": {"<payload field>": {"const": "<value>"}}}}.',
        ),
      }),
    },
    async function createSubscriptionFilter({
      subscriptionId,
      createSubscriptionFilterRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${NOTIFICATION_API_PATH}/subscription/${encodeURIComponent(subscriptionId)}/filter`,
        tokenKind: 'user',
        document: createSubscriptionFilterRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/notification/resources/subscription/methods/getSubscription */
  server.registerTool(
    'ebay_notification_get_subscription',
    {
      description:
        'Returns one notification subscription, including its filter ID if it has a filter.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        subscriptionId: string()
          .min(1)
          .describe('The subscription ID, from ebay_get_subscriptions.'),
      }),
    },
    async function getSubscription({ subscriptionId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${NOTIFICATION_API_PATH}/subscription/${encodeURIComponent(subscriptionId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/notification/resources/subscription/methods/updateSubscription */
  server.registerTool(
    'ebay_update_subscription',
    {
      description: 'Changes a live notification subscription.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        subscriptionId: string()
          .min(1)
          .describe(
            'The ID of the subscription to change, from ebay_get_subscriptions.',
          ),
        updateSubscriptionRequest: looseObject({}).describe(
          'eBay UpdateSubscriptionRequest, such as {"destinationId": "<destination ID>", "status": "DISABLED", "payload": {"format": "JSON", "deliveryProtocol": "HTTPS", "schemaVersion": "1.0"}}.',
        ),
      }),
    },
    async function updateSubscription({
      subscriptionId,
      updateSubscriptionRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'PUT',
        path: `${NOTIFICATION_API_PATH}/subscription/${encodeURIComponent(subscriptionId)}`,
        tokenKind: 'user',
        document: updateSubscriptionRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/notification/resources/subscription/methods/deleteSubscription */
  server.registerTool(
    'ebay_delete_subscription',
    {
      description: 'Deletes a notification subscription, whatever its status.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        subscriptionId: string()
          .min(1)
          .describe(
            'The ID of the subscription to delete, from ebay_get_subscriptions.',
          ),
      }),
    },
    async function deleteSubscription({ subscriptionId }) {
      const ebayReply = await client.sendRequest({
        method: 'DELETE',
        path: `${NOTIFICATION_API_PATH}/subscription/${encodeURIComponent(subscriptionId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/notification/resources/subscription/methods/getSubscriptionFilter */
  server.registerTool(
    'ebay_get_subscription_filter',
    {
      description: 'Returns the details of one subscription filter.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filterId: string()
          .min(1)
          .describe('The filter ID, from ebay_notification_get_subscription.'),
        subscriptionId: string()
          .min(1)
          .describe(
            'The unique identifier of the subscription associated with the filter.',
          ),
      }),
    },
    async function getSubscriptionFilter({ filterId, subscriptionId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${NOTIFICATION_API_PATH}/subscription/${encodeURIComponent(subscriptionId)}/filter/${encodeURIComponent(filterId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/notification/resources/subscription/methods/deleteSubscriptionFilter */
  server.registerTool(
    'ebay_delete_subscription_filter',
    {
      description:
        "Disables a subscription's active filter so a new one can be added. A PENDING filter can't be disabled.",
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        filterId: string()
          .min(1)
          .describe(
            'The ID of the filter to disable, from ebay_notification_get_subscription.',
          ),
        subscriptionId: string()
          .min(1)
          .describe(
            'The unique identifier of the subscription associated with the filter to delete.',
          ),
      }),
    },
    async function deleteSubscriptionFilter({ filterId, subscriptionId }) {
      const ebayReply = await client.sendRequest({
        method: 'DELETE',
        path: `${NOTIFICATION_API_PATH}/subscription/${encodeURIComponent(subscriptionId)}/filter/${encodeURIComponent(filterId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/notification/resources/subscription/methods/disableSubscription */
  server.registerTool(
    'ebay_disable_subscription',
    {
      description:
        "Stops a subscription's notifications until ebay_enable_subscription turns it back on.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        subscriptionId: string()
          .min(1)
          .describe(
            'The unique identifier of an enabled subscription that will be disabled.',
          ),
      }),
    },
    async function disableSubscription({ subscriptionId }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${NOTIFICATION_API_PATH}/subscription/${encodeURIComponent(subscriptionId)}/disable`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/notification/resources/subscription/methods/enableSubscription */
  server.registerTool(
    'ebay_enable_subscription',
    {
      description:
        'Turns a disabled subscription back on, so notifications are sent again.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        subscriptionId: string()
          .min(1)
          .describe(
            'The unique identifier of a disabled subscription that will be enabled.',
          ),
      }),
    },
    async function enableSubscription({ subscriptionId }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${NOTIFICATION_API_PATH}/subscription/${encodeURIComponent(subscriptionId)}/enable`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/notification/resources/subscription/methods/testSubscription */
  server.registerTool(
    'ebay_test_subscription',
    {
      description:
        "Sends a mock notification to a subscription's destination to test it end to end.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        subscriptionId: string()
          .min(1)
          .describe(
            'The ID of the subscription to test, from ebay_get_subscriptions.',
          ),
      }),
    },
    async function testSubscription({ subscriptionId }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${NOTIFICATION_API_PATH}/subscription/${encodeURIComponent(subscriptionId)}/test`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );
}
