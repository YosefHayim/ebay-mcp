import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';

import type { EbayClient } from '../ebay/ebay-client.js';

const NOTIFICATION_API_PATH = '/commerce/notification/v1';
const continuationTokenField = string()
  .optional()
  .describe(
    'This string value can be used to return the next page in the result set.',
  );

function registerConfigTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/commerce/notification/resources/config/methods/getConfig */
  server.registerTool(
    'ebay_get_config',
    {
      description:
        'This method allows applications to retrieve a previously created configuration.',
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function getConfig() {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${NOTIFICATION_API_PATH}/config`,
        tokenKind: 'application',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/notification/resources/config/methods/updateConfig */
  server.registerTool(
    'ebay_update_config',
    {
      description:
        'This method allows applications to create a new configuration or update an existing configuration.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        config: looseObject({}).optional().describe('eBay Config.'),
      }),
    },
    async function updateConfig({ config }) {
      const ebayReply = await client.sendRequest({
        method: 'PUT',
        path: `${NOTIFICATION_API_PATH}/config`,
        tokenKind: 'application',
        document: config,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerDestinationTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/commerce/notification/resources/destination/methods/getDestinations */
  server.registerTool(
    'ebay_get_destinations',
    {
      description:
        'This method allows applications to retrieve a paginated collection of destination resources and related details.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        continuationToken: continuationTokenField,
        limit: string()
          .optional()
          .describe(
            'The maximum number of destinations to return per page from the result set.',
          ),
      }),
    },
    async function getDestinations({ continuationToken, limit }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${NOTIFICATION_API_PATH}/destination`,
        tokenKind: 'application',
        query: { continuation_token: continuationToken, limit },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/notification/resources/destination/methods/createDestination */
  server.registerTool(
    'ebay_create_destination',
    {
      description:
        'This method allows applications to create a destination. A destination is an endpoint that receives HTTP push notifications.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        destinationRequest: looseObject({})
          .optional()
          .describe('eBay DestinationRequest.'),
      }),
    },
    async function createDestination({ destinationRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${NOTIFICATION_API_PATH}/destination`,
        tokenKind: 'application',
        document: destinationRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/notification/resources/destination/methods/getDestination */
  server.registerTool(
    'ebay_get_destination',
    {
      description:
        'This method allows applications to fetch the details for a destination.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        destinationId: string()
          .min(1)
          .describe(
            'The unique identifier of the destination to retrieve. Use getDestinations to retrieve destination IDs.',
          ),
      }),
    },
    async function getDestination({ destinationId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${NOTIFICATION_API_PATH}/destination/${encodeURIComponent(destinationId)}`,
        tokenKind: 'application',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/notification/resources/destination/methods/updateDestination */
  server.registerTool(
    'ebay_update_destination',
    {
      description: 'This method allows applications to update a destination.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        destinationId: string()
          .min(1)
          .describe('The unique identifier for the destination.'),
        destinationRequest: looseObject({})
          .optional()
          .describe('eBay DestinationRequest.'),
      }),
    },
    async function updateDestination({ destinationId, destinationRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'PUT',
        path: `${NOTIFICATION_API_PATH}/destination/${encodeURIComponent(destinationId)}`,
        tokenKind: 'application',
        document: destinationRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/notification/resources/destination/methods/deleteDestination */
  server.registerTool(
    'ebay_delete_destination',
    {
      description:
        'This method provides applications a way to delete a destination.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        destinationId: string()
          .min(1)
          .describe(
            'The unique identifier of the destination to delete. Only disabled or marked down destinations can be deleted, and enabled destinations cannot be deleted.',
          ),
      }),
    },
    async function deleteDestination({ destinationId }) {
      const ebayReply = await client.sendRequest({
        method: 'DELETE',
        path: `${NOTIFICATION_API_PATH}/destination/${encodeURIComponent(destinationId)}`,
        tokenKind: 'application',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerPublicKeyTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/commerce/notification/resources/public_key/methods/getPublicKey */
  server.registerTool(
    'ebay_get_public_key',
    {
      description:
        'This method allows users to retrieve a public key using a specified key ID.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        publicKeyId: string()
          .min(1)
          .describe(
            'The unique key ID that is used to retrieve the public key.',
          ),
      }),
    },
    async function getPublicKey({ publicKeyId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${NOTIFICATION_API_PATH}/public_key/${encodeURIComponent(publicKeyId)}`,
        tokenKind: 'application',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerSubscriptionTools(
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
          .describe('eBay CreateSubscriptionRequest.'),
      }),
    },
    async function createSubscription({ createSubscriptionRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${NOTIFICATION_API_PATH}/subscription`,
        tokenKind: 'user',
        document: createSubscriptionRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
          .describe('eBay CreateSubscriptionFilterRequest.'),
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
          .describe('eBay UpdateSubscriptionRequest.'),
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerTopicTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/commerce/notification/resources/topic/methods/getTopic */
  server.registerTool(
    'ebay_get_topic',
    {
      description:
        'This method allows applications to retrieve details for the specified topic.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        topicId: string()
          .min(1)
          .describe(
            'The unique identifier of the notification topic for which the details are retrieved.',
          ),
      }),
    },
    async function getTopic({ topicId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${NOTIFICATION_API_PATH}/topic/${encodeURIComponent(topicId)}`,
        tokenKind: 'application',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/notification/resources/topic/methods/getTopics */
  server.registerTool(
    'ebay_get_topics',
    {
      description:
        'This method returns a paginated collection of all supported topics, along with the details for the topics.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        continuationToken: continuationTokenField,
        limit: string()
          .optional()
          .describe(
            'The maximum number of notification topics to return per page from the result set.',
          ),
      }),
    },
    async function getTopics({ continuationToken, limit }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${NOTIFICATION_API_PATH}/topic`,
        tokenKind: 'application',
        query: { continuation_token: continuationToken, limit },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

export function registerCommerceNotificationTools(
  server: McpServer,
  client: EbayClient,
): void {
  registerConfigTools(server, client);
  registerDestinationTools(server, client);
  registerPublicKeyTools(server, client);
  registerSubscriptionTools(server, client);
  registerTopicTools(server, client);
}
