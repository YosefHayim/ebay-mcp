import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';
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
      description:
        'This method allows applications to retrieve a list of all subscriptions.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        continuationToken: continuationTokenField,
        limit: string()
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
        'This method allows applications to create a subscription for a topic and supported schema version.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        createSubscriptionRequest: looseObject({})
          .optional()
          .describe(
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
        'This method allows applications to create a filter for a subscription.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        subscriptionId: string()
          .min(1)
          .describe(
            'The unique identifier of the subscription for which a filter will be created.',
          ),
        createSubscriptionFilterRequest: looseObject({})
          .optional()
          .describe(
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
        'This method allows applications to retrieve subscription details for the specified subscription.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        subscriptionId: string()
          .min(1)
          .describe(
            'The unique identifier of the subscription to retrieve. Use getSubscriptions to retrieve subscription IDs.',
          ),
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
      description:
        'This method allows applications to update a subscription. Subscriptions allow applications to express interest in notifications and keep receiving the information relevant to their business.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        subscriptionId: string()
          .min(1)
          .describe(
            'The unique identifier for the subscription to update. Use getSubscriptions to retrieve subscription IDs.',
          ),
        updateSubscriptionRequest: looseObject({})
          .optional()
          .describe(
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
      description:
        'This method allows applications to delete a subscription. Subscriptions can be deleted regardless of status.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        subscriptionId: string()
          .min(1)
          .describe(
            'The unique identifier of the subscription to delete. Use getSubscriptions to retrieve subscription IDs.',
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
      description:
        'This method allows applications to retrieve the filter details for the specified subscription filter.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filterId: string()
          .min(1)
          .describe(
            'The unique identifier of the subscription filter. filterId field in getSubscription and getSubscription responses.',
          ),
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
        'This method allows applications to disable the active filter on a subscription, so that a new subscription filter may be added.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        filterId: string()
          .min(1)
          .describe(
            'The unique identifier of the subscription filter to delete. filterId field in getSubscription and getSubscription responses.',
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
        'This method disables a subscription, which prevents the subscription from providing notifications.',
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
        'This method allows applications to enable a disabled subscription.',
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
        'This method triggers a mocked test payload that includes a notification ID, publish date, and so on.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        subscriptionId: string()
          .min(1)
          .describe(
            'The unique identifier of the subscription to test. Use getSubscriptions to retrieve subscription IDs.',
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
