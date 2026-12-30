import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';
import { BUY_GUEST_ORDER_SCOPE } from '../../ebay/sign-in/oauth-scopes.js';

const ORDER_API_PATH = '/buy/order/v2';

const checkoutSessionIdField = string()
  .min(1)
  .describe(
    'The checkout session ID, from ebay_initiate_guest_checkout_session.',
  );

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
        'Starts a guest checkout, the first step of a guest purchase. Nothing is bought: the buyer pays later in the Checkout with eBay widget.',
      annotations: { readOnlyHint: false, destructiveHint: false },
      inputSchema: object({
        createGuestCheckoutSessionRequestV2: looseObject({}).describe(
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
      description: 'Returns one guest checkout session.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        checkoutSessionId: checkoutSessionIdField,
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
        'Adds a coupon to a guest checkout session for all eligible items.',
      annotations: { readOnlyHint: false, destructiveHint: false },
      inputSchema: object({
        checkoutSessionId: checkoutSessionIdField,
        couponRequest: looseObject({}).describe(COUPON_REQUEST_DESCRIPTION),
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
      description: 'Removes a coupon from a guest checkout session.',
      annotations: { readOnlyHint: false, destructiveHint: false },
      inputSchema: object({
        checkoutSessionId: checkoutSessionIdField,
        couponRequest: looseObject({}).describe(COUPON_REQUEST_DESCRIPTION),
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
        'Changes the quantity of one line item in a guest checkout session.',
      annotations: { readOnlyHint: false, destructiveHint: false },
      inputSchema: object({
        checkoutSessionId: checkoutSessionIdField,
        updateQuantity: looseObject({}).describe(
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
        'Changes the shipping address of the order in a guest checkout session.',
      annotations: { readOnlyHint: false, destructiveHint: false },
      inputSchema: object({
        checkoutSessionId: checkoutSessionIdField,
        shippingAddress: looseObject({}).describe(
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
        'Changes the shipping method of one line item in a guest checkout session.',
      annotations: { readOnlyHint: false, destructiveHint: false },
      inputSchema: object({
        checkoutSessionId: checkoutSessionIdField,
        updateShippingOption: looseObject({}).describe(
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
        'Returns one guest purchase order. It needs the purchase order ID of a finished guest purchase, not a checkout session ID.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        purchaseOrderId: string()
          .min(1)
          .describe(
            "The ID of the guest buyer's purchase order, not the checkout session ID.",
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
