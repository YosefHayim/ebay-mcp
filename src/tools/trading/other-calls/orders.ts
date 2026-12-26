import type { McpServer } from '@modelcontextprotocol/server';
import {
  array,
  boolean,
  enum as choice,
  looseObject,
  number,
  object,
  string,
} from 'zod';

import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';

const itemIdField = string()
  .optional()
  .describe('The eBay item ID. Use it together with transactionId.');

const transactionIdField = string()
  .optional()
  .describe('The sale (transaction) ID of the line item, used with itemId.');

const orderIdField = string()
  .optional()
  .describe('The eBay order ID, for the whole order.');

const orderLineItemIdField = string()
  .optional()
  .describe('One line item, instead of itemId and transactionId.');

const modTimeFromField = string()
  .optional()
  .describe('Earliest change time, in ISO 8601. Use it with modTimeTo.');

const modTimeToField = string()
  .optional()
  .describe('Latest change time, in ISO 8601.');

const numberOfDaysField = number()
  .int()
  .min(1)
  .max(30)
  .optional()
  .describe('Look this many days back, used instead of a time range.');

const pageNumberField = number()
  .int()
  .min(1)
  .default(1)
  .describe('Page to return, starting at 1.');

const includeFinalValueFeeField = boolean()
  .optional()
  .describe('True to also return the final value fee of each line item.');

export function registerTradingOrderTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/AddOrder.html */
  server.registerTool(
    'ebay_add_order',
    {
      description:
        "Combines two or more of one buyer's unpaid line items into a single Combined Invoice order, which changes what the buyer has to pay; ask the seller first. Uses the Trading call AddOrder.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        order: looseObject({}).describe(
          'The Trading Order with its eBay XML names: CreatingUserRole, PaymentMethods, Total, TransactionArray, and optionally ShippingDetails. Example: {"CreatingUserRole": "Seller", "Total": {"#text": "20.00", "@_currencyID": "USD"}, "TransactionArray": {"Transaction": [{"OrderLineItemID": "110-1"}, {"OrderLineItemID": "110-2"}]}}.',
        ),
      }),
    },
    async function addOrder({ order }) {
      const tradingReply = await client.sendTradingCall('AddOrder', {
        Order: order,
      });
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/CompleteSale.html */
  server.registerTool(
    'ebay_complete_sale',
    {
      description:
        'Marks a sale as paid or shipped, sends tracking to the buyer, or leaves the buyer feedback; the buyer sees it, so ask the seller first. Name the sale with orderId, orderLineItemId, or itemId and transactionId. For shipping alone prefer ebay_create_shipping_fulfillment. Uses the Trading call CompleteSale.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        itemId: itemIdField,
        transactionId: transactionIdField,
        orderId: orderIdField,
        orderLineItemId: orderLineItemIdField,
        paid: boolean().optional().describe('True to mark the order as paid.'),
        shipped: boolean()
          .optional()
          .describe('True to mark it shipped, false to unmark it.'),
        shipment: looseObject({})
          .optional()
          .describe(
            'Trading Shipment with ShippedTime and ShipmentTrackingDetails, such as {"ShipmentTrackingDetails": {"ShippingCarrierUsed": "USPS", "ShipmentTrackingNumber": "9400100000000000000000"}}.',
          ),
        feedbackInfo: looseObject({})
          .optional()
          .describe(
            'Feedback for the buyer, with all of CommentText, CommentType and TargetUser, such as {"CommentType": "Positive", "CommentText": "Fast payment", "TargetUser": "buyer_id"}.',
          ),
      }),
    },
    async function completeSale({
      itemId,
      transactionId,
      orderId,
      orderLineItemId,
      paid,
      shipped,
      shipment,
      feedbackInfo,
    }) {
      const tradingReply = await client.sendTradingCall('CompleteSale', {
        ItemID: itemId,
        TransactionID: transactionId,
        OrderID: orderId,
        OrderLineItemID: orderLineItemId,
        Paid: paid,
        Shipped: shipped,
        Shipment: shipment,
        FeedbackInfo: feedbackInfo,
      });
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetOrders.html */
  server.registerTool(
    'ebay_trading_get_orders',
    {
      description:
        'Lists orders of the last 90 days where the user is the seller or the buyer. Give orderIds, numberOfDays, or a created or changed time range. Sellers: prefer ebay_get_orders. Uses the Trading call GetOrders.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        orderIds: array(string())
          .min(1)
          .optional()
          .describe('Only these orders; the other filters are then ignored.'),
        createTimeFrom: string()
          .optional()
          .describe(
            'Earliest creation time, in ISO 8601. Use it with createTimeTo.',
          ),
        createTimeTo: string()
          .optional()
          .describe('Latest creation time, in ISO 8601.'),
        modTimeFrom: modTimeFromField,
        modTimeTo: modTimeToField,
        numberOfDays: numberOfDaysField,
        orderRole: choice(['Seller', 'Buyer'])
          .optional()
          .describe('Seller (the default) or Buyer.'),
        orderStatus: choice([
          'Active',
          'All',
          'CancelPending',
          'Cancelled',
          'Completed',
          'Inactive',
          'Shipped',
        ])
          .optional()
          .describe('Only orders in this state.'),
        sortingOrder: choice(['Ascending', 'Descending'])
          .optional()
          .describe('By change date. Ascending, oldest first, is the default.'),
        includeFinalValueFee: includeFinalValueFeeField,
        listingType: choice(['Chinese', 'FixedPriceItem'])
          .optional()
          .describe('Only orders from auctions (Chinese) or fixed price.'),
        pageNumber: pageNumberField,
        entriesPerPage: number()
          .int()
          .min(1)
          .max(100)
          .default(25)
          .describe('How many orders one page holds, up to 100.'),
      }),
    },
    async function getTradingOrders({
      orderIds,
      createTimeFrom,
      createTimeTo,
      modTimeFrom,
      modTimeTo,
      numberOfDays,
      orderRole,
      orderStatus,
      sortingOrder,
      includeFinalValueFee,
      listingType,
      pageNumber,
      entriesPerPage,
    }) {
      let orderIdArray: { OrderID: string[] } | undefined;

      if (orderIds != null) {
        orderIdArray = { OrderID: orderIds };
      }

      const tradingReply = await client.sendTradingCall('GetOrders', {
        OrderIDArray: orderIdArray,
        CreateTimeFrom: createTimeFrom,
        CreateTimeTo: createTimeTo,
        ModTimeFrom: modTimeFrom,
        ModTimeTo: modTimeTo,
        NumberOfDays: numberOfDays,
        OrderRole: orderRole,
        OrderStatus: orderStatus,
        SortingOrder: sortingOrder,
        IncludeFinalValueFee: includeFinalValueFee,
        ListingType: listingType,
        Pagination: { EntriesPerPage: entriesPerPage, PageNumber: pageNumber },
      });
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetSellerTransactions.html */
  server.registerTool(
    'ebay_get_seller_transactions',
    {
      description:
        "Lists the seller's sold line items of the last 90 days, by change time, number of days, or SKU. Prefer ebay_get_orders. Uses the Trading call GetSellerTransactions.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        modTimeFrom: modTimeFromField,
        modTimeTo: modTimeToField,
        numberOfDays: numberOfDaysField,
        skus: array(string())
          .min(1)
          .optional()
          .describe('Only sales of these SKUs.'),
        includeContainingOrder: boolean()
          .optional()
          .describe('True to also return the order ID and order status.'),
        includeFinalValueFee: includeFinalValueFeeField,
        pageNumber: pageNumberField,
        entriesPerPage: number()
          .int()
          .min(1)
          .max(200)
          .default(25)
          .describe('How many sales one page holds, up to 200.'),
        moreFields: looseObject({})
          .optional()
          .describe(
            'More GetSellerTransactions fields with their eBay XML names: InventoryTrackingMethod (ItemID or SKU), or IncludeCodiceFiscale to return buyer tax IDs for Italy and Spain.',
          ),
      }),
    },
    async function getSellerTransactions({
      modTimeFrom,
      modTimeTo,
      numberOfDays,
      skus,
      includeContainingOrder,
      includeFinalValueFee,
      pageNumber,
      entriesPerPage,
      moreFields,
    }) {
      let skuArray: { SKU: string[] } | undefined;

      if (skus != null) {
        skuArray = { SKU: skus };
      }

      const tradingReply = await client.sendTradingCall(
        'GetSellerTransactions',
        {
          ...moreFields,
          ModTimeFrom: modTimeFrom,
          ModTimeTo: modTimeTo,
          NumberOfDays: numberOfDays,
          SKUArray: skuArray,
          IncludeContainingOrder: includeContainingOrder,
          IncludeFinalValueFee: includeFinalValueFee,
          Pagination: {
            EntriesPerPage: entriesPerPage,
            PageNumber: pageNumber,
          },
        },
      );
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/SendInvoice.html */
  server.registerTool(
    'ebay_send_invoice',
    {
      description:
        'Sends the buyer an invoice for an order, optionally changing shipping, tax or the total; it cannot be unsent, so ask the seller first. Name the order with orderId, orderLineItemId, or itemId and transactionId. Uses the Trading call SendInvoice.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        itemId: itemIdField,
        transactionId: transactionIdField,
        orderId: orderIdField,
        orderLineItemId: orderLineItemIdField,
        checkoutInstructions: string()
          .optional()
          .describe('A message to the buyer about payment or returns.'),
        emailCopyToSeller: boolean()
          .optional()
          .describe('True to email the seller a copy.'),
        moreFields: looseObject({})
          .optional()
          .describe(
            'More SendInvoice fields with their eBay XML names, such as ShippingServiceOptions, InternationalShippingServiceOptions, SalesTax, PaymentMethods, SKU (with transactionId) or AdjustmentAmount, such as {"AdjustmentAmount": {"#text": "-2.00", "@_currencyID": "USD"}}.',
          ),
      }),
    },
    async function sendInvoice({
      itemId,
      transactionId,
      orderId,
      orderLineItemId,
      checkoutInstructions,
      emailCopyToSeller,
      moreFields,
    }) {
      const tradingReply = await client.sendTradingCall('SendInvoice', {
        ...moreFields,
        ItemID: itemId,
        TransactionID: transactionId,
        OrderID: orderId,
        OrderLineItemID: orderLineItemId,
        CheckoutInstructions: checkoutInstructions,
        EmailCopyToSeller: emailCopyToSeller,
      });
      return createToolReply(tradingReply);
    },
  );
}
