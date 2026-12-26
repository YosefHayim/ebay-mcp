import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { NOTIFICATION_API_PATH } from './api-path.js';
import { continuationTokenField } from './continuation-token-field.js';

const DESTINATION_REQUEST_DESCRIPTION =
  'eBay DestinationRequest, such as {"name": "my-endpoint", "status": "ENABLED", "deliveryConfig": {"endpoint": "https://example.com/ebay", "verificationToken": "<32 to 80 letters, digits, _ or ->"}}.';

export function registerConfigTools(
  server: McpServer,
  client: EbayClient,
): void {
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
      return createToolReply(ebayReply);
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
        config: looseObject({})
          .optional()
          .describe(
            'eBay Config, such as {"alertEmail": "alerts@example.com"}.',
          ),
      }),
    },
    async function updateConfig({ config }) {
      const ebayReply = await client.sendRequest({
        method: 'PUT',
        path: `${NOTIFICATION_API_PATH}/config`,
        tokenKind: 'application',
        document: config,
      });
      return createToolReply(ebayReply);
    },
  );
}

export function registerDestinationTools(
  server: McpServer,
  client: EbayClient,
): void {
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
      return createToolReply(ebayReply);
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
          .describe(DESTINATION_REQUEST_DESCRIPTION),
      }),
    },
    async function createDestination({ destinationRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${NOTIFICATION_API_PATH}/destination`,
        tokenKind: 'application',
        document: destinationRequest,
      });
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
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
          .describe(DESTINATION_REQUEST_DESCRIPTION),
      }),
    },
    async function updateDestination({ destinationId, destinationRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'PUT',
        path: `${NOTIFICATION_API_PATH}/destination/${encodeURIComponent(destinationId)}`,
        tokenKind: 'application',
        document: destinationRequest,
      });
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
    },
  );
}

export function registerPublicKeyTools(
  server: McpServer,
  client: EbayClient,
): void {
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
      return createToolReply(ebayReply);
    },
  );
}
