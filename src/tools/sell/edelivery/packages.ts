import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { EDELIVERY_API_PATH } from './request-parts.js';

export function registerPackageTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/package/methods/bulkCancelPackages */
  server.registerTool(
    'ebay_bulk_cancel_packages',
    {
      description:
        'Cancels several eDIS packages and their tracking numbers. A package that is being processed cannot be canceled. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        cancelPackagesRequest: looseObject({})
          .optional()
          .describe(
            'eBay CancelPackagesRequest. Required: requests with packageIds. Such as {"requests": {"packageIds": ["<package ID>"]}}.',
          ),
      }),
    },
    async function bulkCancelPackages({ cancelPackagesRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${EDELIVERY_API_PATH}/package/bulk_cancel_packages`,
        tokenKind: 'user',
        document: cancelPackagesRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/package/methods/bulkConfirmPackages */
  server.registerTool(
    'ebay_bulk_confirm_packages',
    {
      description:
        "Confirms the shipping orders of several eDIS packages. This holds the estimated cost in the seller's wallet and sends the pickup request. Only for Greater China sellers with an active eDIS account.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        confirmPackagesRequest: looseObject({})
          .optional()
          .describe(
            'eBay ConfirmPackagesRequest. Required: requests with packageIds. Such as {"requests": {"packageIds": ["<package ID>"]}}.',
          ),
      }),
    },
    async function bulkConfirmPackages({ confirmPackagesRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${EDELIVERY_API_PATH}/package/bulk_confirm_packages`,
        tokenKind: 'user',
        document: confirmPackagesRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/package/methods/bulkDeletePackages */
  server.registerTool(
    'ebay_bulk_delete_packages',
    {
      description:
        'Deletes several eDIS packages. Cancel them first with ebay_bulk_cancel_packages or ebay_cancel_package. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        deletePackagesRequest: looseObject({})
          .optional()
          .describe(
            'eBay DeletePackagesRequest. Required: requests with packageIds (cancelled packages without tracking numbers). Such as {"requests": {"packageIds": ["<package ID>"]}}.',
          ),
      }),
    },
    async function bulkDeletePackages({ deletePackagesRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${EDELIVERY_API_PATH}/package/bulk_delete_packages`,
        tokenKind: 'user',
        document: deletePackagesRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/package/methods/cancelPackage */
  server.registerTool(
    'ebay_cancel_package',
    {
      description:
        'Cancels one eDIS package and its tracking number. A package that is being processed cannot be canceled. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        packageId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the package being canceled.',
          ),
      }),
    },
    async function cancelPackage({ packageId }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${EDELIVERY_API_PATH}/package/${encodeURIComponent(packageId)}/cancel`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/package/methods/clonePackage */
  server.registerTool(
    'ebay_clone_package',
    {
      description:
        'Copies an eDIS package to send it again, with the details it was created with. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        packageId: string()
          .min(1)
          .describe(
            'This path parameter specifies the packageId value of the package to be cloned.',
          ),
      }),
    },
    async function clonePackage({ packageId }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${EDELIVERY_API_PATH}/package/${encodeURIComponent(packageId)}/clone`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/package/methods/confirmPackage */
  server.registerTool(
    'ebay_confirm_package',
    {
      description:
        "Confirms the shipping order of one eDIS package. This holds the estimated cost in the seller's wallet and sends the pickup request. Only for Greater China sellers with an active eDIS account.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        packageId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the package you wish to be confirmed.',
          ),
      }),
    },
    async function confirmPackage({ packageId }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${EDELIVERY_API_PATH}/package/${encodeURIComponent(packageId)}/confirm`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/package/methods/createPackage */
  server.registerTool(
    'ebay_create_package',
    {
      description:
        'Creates an eDIS package for an order, from its size, weight, addresses and items, and returns its packageId and tracking number. Keep the packageId. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        addPackageRequest: looseObject({})
          .optional()
          .describe(
            'eBay AddPackageRequest. Required: packageInfo with every field shown (grams, cm); each item also needs orderLineItem, or listingId and transactionId. Such as {"packageInfo": {"consignPreferenceId": "<ID>", "shipFromAddressId": "<ID>", "shippingServiceId": "<ID>", "packageWeight": 500, "packageLength": 20, "packageWidth": 15, "packageHeight": 5, "shipToAddress": {"contact": "John Doe", "street1": "123 Example Street", "city": "<city>", "province": "TX", "postcode": "78701", "countryCode": "US"}, "items": [{"orderId": "<order ID>", "orderLineItem": "<order line item>", "postedQuantity": 1, "soldQuantity": 1, "soldDate": "2026-01-15T10:00:00.000Z", "soldPrice": {"currency": "USD", "value": "20.00"}}]}}.',
          ),
      }),
    },
    async function createPackage({ addPackageRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${EDELIVERY_API_PATH}/package`,
        tokenKind: 'user',
        document: addPackageRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/package/methods/getPackage */
  server.registerTool(
    'ebay_get_package',
    {
      description:
        'Returns one eDIS package by its packageId, with its size, weight, addresses and items. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        packageId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the package being retrieved.',
          ),
      }),
    },
    async function getPackage({ packageId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${EDELIVERY_API_PATH}/package/${encodeURIComponent(packageId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/package/methods/deletePackage */
  server.registerTool(
    'ebay_delete_package',
    {
      description:
        'Deletes one eDIS package. Cancel it first with ebay_cancel_package. Only for Greater China sellers with an active eDIS account.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        packageId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the package being deleted.',
          ),
      }),
    },
    async function deletePackage({ packageId }) {
      const ebayReply = await client.sendRequest({
        method: 'DELETE',
        path: `${EDELIVERY_API_PATH}/package/${encodeURIComponent(packageId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/package/methods/getPackagesByLineItemID */
  server.registerTool(
    'ebay_get_packages_by_line_item_id',
    {
      description:
        'Finds the eDIS packages of one order line item. Use ebay_get_package for the full details of a package. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        orderLineItemId: string()
          .min(1)
          .describe(
            'This path parameter can be used to specify the unique identifier of the line item that is part of the package being retrieved.',
          ),
      }),
    },
    async function getPackagesByLineItemID({ orderLineItemId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${EDELIVERY_API_PATH}/package/${encodeURIComponent(orderLineItemId)}/item`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );
}
