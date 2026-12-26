import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { FULFILLMENT_API_PATH } from './request-parts.js';

export function registerShippingFulfillmentTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/fulfillment/resources/shipping_fulfillment/methods/getShippingFulfillments */
  server.registerTool(
    'ebay_get_shipping_fulfillments',
    {
      description:
        "Use this call to retrieve the contents of all fulfillments currently defined for a specified order based on the order's unique identifier, orderId.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        orderId: string()
          .min(1)
          .describe(
            'This path parameter is used to specify the unique identifier of the order associated with the shipping fulfillments being retrieved.',
          ),
      }),
    },
    async function getShippingFulfillments({ orderId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FULFILLMENT_API_PATH}/order/${encodeURIComponent(orderId)}/shipping_fulfillment`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/fulfillment/resources/shipping_fulfillment/methods/createShippingFulfillment */
  server.registerTool(
    'ebay_create_shipping_fulfillment',
    {
      description:
        "When you group an order's line items into one or more packages, each package requires a corresponding plan for handling, addressing, and shipping; this is a shipping fulfillment.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        orderId: string()
          .min(1)
          .describe(
            'This path parameter is used to specify the unique identifier of the order associated with the shipping fulfillment being created.',
          ),
        shippingFulfillmentDetails: looseObject({}).describe(
          'eBay ShippingFulfillmentDetails. Send shippingCarrierCode and trackingNumber together. Such as {"lineItems": [{"lineItemId": "<id>", "quantity": 1}], "shippingCarrierCode": "USPS", "trackingNumber": "<number>"}.',
        ),
      }),
    },
    async function createShippingFulfillment({
      orderId,
      shippingFulfillmentDetails,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${FULFILLMENT_API_PATH}/order/${encodeURIComponent(orderId)}/shipping_fulfillment`,
        tokenKind: 'user',
        document: shippingFulfillmentDetails,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/fulfillment/resources/shipping_fulfillment/methods/createAdditionalShippingFulfillment */
  server.registerTool(
    'ebay_create_additional_shipping_fulfillment',
    {
      description:
        'Adds one more package, with its own tracking number, to an order that already has a shipping fulfillment. The existing packages stay as they are, and the buyer sees the new tracking.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        orderId: string()
          .min(1)
          .describe('The eBay order ID, from ebay_get_orders.'),
        shippingTrackingDetails: looseObject({}).describe(
          'eBay ShippingTrackingDetails: trackingNumber, shippingCarrierCode, lineItems (a list with lineItemId and quantity), and shippedDate, which is now when left out.',
        ),
      }),
    },
    async function createAdditionalShippingFulfillment({
      orderId,
      shippingTrackingDetails,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${FULFILLMENT_API_PATH}/order/${encodeURIComponent(orderId)}/shipping_fulfillment/create_additional`,
        tokenKind: 'user',
        document: shippingTrackingDetails,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/fulfillment/resources/shipping_fulfillment/methods/getShippingFulfillment */
  server.registerTool(
    'ebay_get_shipping_fulfillment',
    {
      description:
        "Use this call to retrieve the contents of a fulfillment based on its unique identifier, fulfillmentId (combined with the associated order's orderId).",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        fulfillmentId: string()
          .min(1)
          .describe(
            'This path parameter is used to specify the unique identifier of the shipping fulfillment being retrieved.',
          ),
        orderId: string()
          .min(1)
          .describe(
            'This path parameter is used to specify the unique identifier of the order associated with the shipping fulfillment being retrieved.',
          ),
      }),
    },
    async function getShippingFulfillment({ fulfillmentId, orderId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FULFILLMENT_API_PATH}/order/${encodeURIComponent(orderId)}/shipping_fulfillment/${encodeURIComponent(fulfillmentId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );
}
