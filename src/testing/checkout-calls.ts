import type { RestCallExample } from './rest-calls.js';

const SESSION_URL =
  'https://apix.sandbox.ebay.com/buy/order/v1/checkout_session';

const SHIPPING_ADDRESS = {
  recipient: 'Ann Lee',
  phoneNumber: '+14085550100',
  addressLine1: '1 Main St',
  city: 'San Jose',
  stateOrProvince: 'CA',
  postalCode: '95125',
  country: 'US',
};

export const CHECKOUT_CALLS: RestCallExample[] = [
  {
    toolName: 'ebay_initiate_checkout_session',
    toolArguments: {
      lineItemInputs: [{ itemId: 'v1|123456789012|0', quantity: 1 }],
      shippingAddress: SHIPPING_ADDRESS,
    },
    sentCall: `POST ${SESSION_URL}/initiate`,
    sentDocument: {
      lineItemInputs: [{ itemId: 'v1|123456789012|0', quantity: 1 }],
      shippingAddress: SHIPPING_ADDRESS,
    },
  },
  {
    toolName: 'ebay_get_checkout_session',
    toolArguments: { checkoutSessionId: 'session-1' },
    sentCall: `GET ${SESSION_URL}/session-1`,
    sentDocument: null,
  },
  {
    toolName: 'ebay_apply_coupon',
    toolArguments: {
      checkoutSessionId: 'session-1',
      redemptionCode: 'SAVE10',
    },
    sentCall: `POST ${SESSION_URL}/session-1/apply_coupon`,
    sentDocument: { redemptionCode: 'SAVE10' },
  },
  {
    toolName: 'ebay_remove_coupon',
    toolArguments: {
      checkoutSessionId: 'session-1',
      redemptionCode: 'SAVE10',
    },
    sentCall: `POST ${SESSION_URL}/session-1/remove_coupon`,
    sentDocument: { redemptionCode: 'SAVE10' },
  },
  {
    toolName: 'ebay_update_addon_services_status',
    toolArguments: {
      checkoutSessionId: 'session-1',
      lineItemId: 'line-1',
      addonServices: [{ serviceId: 'service-1', selected: true }],
    },
    sentCall: `POST ${SESSION_URL}/session-1/update_add_on_services_status`,
    sentDocument: {
      lineItemId: 'line-1',
      addonServices: [{ serviceId: 'service-1', selected: true }],
    },
  },
  {
    toolName: 'ebay_update_quantity',
    toolArguments: {
      checkoutSessionId: 'session-1',
      lineItemId: 'line-1',
      quantity: 2,
    },
    sentCall: `POST ${SESSION_URL}/session-1/update_quantity`,
    sentDocument: { lineItemId: 'line-1', quantity: 2 },
  },
  {
    toolName: 'ebay_update_shipping_address',
    toolArguments: {
      checkoutSessionId: 'session-1',
      shippingAddress: SHIPPING_ADDRESS,
    },
    sentCall: `POST ${SESSION_URL}/session-1/update_shipping_address`,
    sentDocument: SHIPPING_ADDRESS,
  },
  {
    toolName: 'ebay_update_shipping_option',
    toolArguments: {
      checkoutSessionId: 'session-1',
      lineItemId: 'line-1',
      shippingOptionId: 'option-1',
    },
    sentCall: `POST ${SESSION_URL}/session-1/update_shipping_option`,
    sentDocument: { lineItemId: 'line-1', shippingOptionId: 'option-1' },
  },
  {
    toolName: 'ebay_place_order',
    toolArguments: { checkoutSessionId: 'session-1' },
    sentCall: `POST ${SESSION_URL}/session-1/place_order`,
    sentDocument: {},
  },
  {
    toolName: 'ebay_get_purchase_order',
    toolArguments: { purchaseOrderId: 'order-1' },
    sentCall:
      'GET https://apix.sandbox.ebay.com/buy/order/v1/purchase_order/order-1',
    sentDocument: null,
  },
];
