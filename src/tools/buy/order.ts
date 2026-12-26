import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';
import { BUY_GUEST_ORDER_SCOPE } from '../../ebay/oauth-scopes.js';

const ORDER_API_PATH = '/buy/order/v2';
const COUPON_REQUEST_DESCRIPTION =
  'eBay CouponRequest. Required: redemptionCode. Such as {"redemptionCode": "SAVE10"}.';

export function registerBuyOrderTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/buy/order/v2/resources/guest_checkout_session/methods/initiateGuestCheckoutSession */
  server.registerTool(
    'ebay_initiate_guest_checkout_session',
    {
      description:
        'This method creates an eBay guest checkout session, the first step of a guest purchase. The session is not an order and nothing is bought by this call: the buyer pays later in the Checkout with eBay widget.',
      annotations: { readOnlyHint: false, destructiveHint: false },
      inputSchema: object({
        createGuestCheckoutSessionRequestV2: looseObject({})
          .optional()
          .describe(
            'eBay CreateGuestCheckoutSessionRequestV2, such as {"contactEmail": "jane@example.com", "lineItemInputs": [{"itemId": "v1|<item number>|0", "quantity": 1}], "shippingAddress": {"recipient": {"firstName": "Jane", "lastName": "Doe"}, "addressLine1": "123 Example Street", "city": "Austin", "stateOrProvince": "TX", "postalCode": "78701", "country": "US"}}.',
          ),
      }),
    },
    async function initiateGuestCheckoutSession({
      createGuestCheckoutSessionRequestV2,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${ORDER_API_PATH}/guest_checkout_session/initiate`,
        tokenKind: 'application',
        applicationScope: BUY_GUEST_ORDER_SCOPE,
        host: 'apix',
        document: createGuestCheckoutSessionRequestV2,
        takesBuyerLocation: true,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/order/v2/resources/guest_checkout_session/methods/getGuestCheckoutSession */
  server.registerTool(
    'ebay_get_guest_checkout_session',
    {
      description:
        'This method returns the details of the specified guest checkout session.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        checkoutSessionId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned session identifier for a specific eBay marketplace.',
          ),
      }),
    },
    async function getGuestCheckoutSession({ checkoutSessionId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ORDER_API_PATH}/guest_checkout_session/${encodeURIComponent(checkoutSessionId)}`,
        tokenKind: 'application',
        applicationScope: BUY_GUEST_ORDER_SCOPE,
        host: 'apix',
        takesBuyerLocation: true,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/order/v2/resources/guest_checkout_session/methods/applyGuestCoupon */
  server.registerTool(
    'ebay_apply_guest_coupon',
    {
      description:
        'This method adds a coupon to an eBay guest checkout session and applies it to all the eligible items in the order.',
      annotations: { readOnlyHint: false, destructiveHint: false },
      inputSchema: object({
        checkoutSessionId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned session identifier for a specific eBay marketplace.',
          ),
        couponRequest: looseObject({})
          .optional()
          .describe(COUPON_REQUEST_DESCRIPTION),
      }),
    },
    async function applyGuestCoupon({ checkoutSessionId, couponRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${ORDER_API_PATH}/guest_checkout_session/${encodeURIComponent(checkoutSessionId)}/apply_coupon`,
        tokenKind: 'application',
        applicationScope: BUY_GUEST_ORDER_SCOPE,
        host: 'apix',
        document: couponRequest,
        takesBuyerLocation: true,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/order/v2/resources/guest_checkout_session/methods/removeGuestCoupon */
  server.registerTool(
    'ebay_remove_guest_coupon',
    {
      description:
        'This method removes a coupon from an eBay guest checkout session.',
      annotations: { readOnlyHint: false, destructiveHint: false },
      inputSchema: object({
        checkoutSessionId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned session identifier for a specific eBay marketplace.',
          ),
        couponRequest: looseObject({})
          .optional()
          .describe(COUPON_REQUEST_DESCRIPTION),
      }),
    },
    async function removeGuestCoupon({ checkoutSessionId, couponRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${ORDER_API_PATH}/guest_checkout_session/${encodeURIComponent(checkoutSessionId)}/remove_coupon`,
        tokenKind: 'application',
        applicationScope: BUY_GUEST_ORDER_SCOPE,
        host: 'apix',
        document: couponRequest,
        takesBuyerLocation: true,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/order/v2/resources/guest_checkout_session/methods/updateGuestQuantity */
  server.registerTool(
    'ebay_update_guest_quantity',
    {
      description:
        'This method changes the quantity of the specified line item in an eBay guest checkout session.',
      annotations: { readOnlyHint: false, destructiveHint: false },
      inputSchema: object({
        checkoutSessionId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned session identifier for a specific eBay marketplace.',
          ),
        updateQuantity: looseObject({})
          .optional()
          .describe(
            'eBay UpdateQuantity, such as {"lineItemId": "<line item ID>", "quantity": 2}.',
          ),
      }),
    },
    async function updateGuestQuantity({ checkoutSessionId, updateQuantity }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${ORDER_API_PATH}/guest_checkout_session/${encodeURIComponent(checkoutSessionId)}/update_quantity`,
        tokenKind: 'application',
        applicationScope: BUY_GUEST_ORDER_SCOPE,
        host: 'apix',
        document: updateQuantity,
        takesBuyerLocation: true,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/order/v2/resources/guest_checkout_session/methods/updateGuestShippingAddress */
  server.registerTool(
    'ebay_update_guest_shipping_address',
    {
      description:
        'This method changes the shipping address for the order in an eBay guest checkout session.',
      annotations: { readOnlyHint: false, destructiveHint: false },
      inputSchema: object({
        checkoutSessionId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned session identifier for a specific eBay marketplace.',
          ),
        shippingAddress: looseObject({})
          .optional()
          .describe(
            'eBay ShippingAddressImpl, such as {"recipient": {"firstName": "Jane", "lastName": "Doe"}, "addressLine1": "123 Example Street", "city": "Austin", "stateOrProvince": "TX", "postalCode": "78701", "country": "US"}.',
          ),
      }),
    },
    async function updateGuestShippingAddress({
      checkoutSessionId,
      shippingAddress,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${ORDER_API_PATH}/guest_checkout_session/${encodeURIComponent(checkoutSessionId)}/update_shipping_address`,
        tokenKind: 'application',
        applicationScope: BUY_GUEST_ORDER_SCOPE,
        host: 'apix',
        document: shippingAddress,
        takesBuyerLocation: true,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/order/v2/resources/guest_checkout_session/methods/updateGuestShippingOption */
  server.registerTool(
    'ebay_update_guest_shipping_option',
    {
      description:
        'This method changes the shipping method for the specified line item in an eBay guest checkout session.',
      annotations: { readOnlyHint: false, destructiveHint: false },
      inputSchema: object({
        checkoutSessionId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned session identifier for a specific eBay marketplace.',
          ),
        updateShippingOption: looseObject({})
          .optional()
          .describe(
            'eBay UpdateShippingOption, such as {"lineItemId": "<line item ID>", "shippingOptionId": "<shipping option ID>"}.',
          ),
      }),
    },
    async function updateGuestShippingOption({
      checkoutSessionId,
      updateShippingOption,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${ORDER_API_PATH}/guest_checkout_session/${encodeURIComponent(checkoutSessionId)}/update_shipping_option`,
        tokenKind: 'application',
        applicationScope: BUY_GUEST_ORDER_SCOPE,
        host: 'apix',
        document: updateShippingOption,
        takesBuyerLocation: true,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/order/v2/resources/guest_purchase_order/methods/getGuestPurchaseOrder */
  server.registerTool(
    'ebay_get_guest_purchase_order',
    {
      description:
        'This method retrieves the details about a specific guest purchase order. It needs the purchase order ID from a finished guest purchase, not a checkout session ID.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        purchaseOrderId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of a purchase order made by a guest buyer, for which details are to be retrieved.',
          ),
      }),
    },
    async function getGuestPurchaseOrder({ purchaseOrderId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ORDER_API_PATH}/guest_purchase_order/${encodeURIComponent(purchaseOrderId)}`,
        tokenKind: 'application',
        applicationScope: BUY_GUEST_ORDER_SCOPE,
        host: 'apix',
        takesBuyerLocation: true,
      });
      return createToolReply(ebayReply);
    },
  );
}
