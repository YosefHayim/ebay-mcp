import type { TradingCallExample } from './trading-call-example.js';

const COMBINED_ORDER = {
  CreatingUserRole: 'Seller',
  TransactionArray: {
    Transaction: [{ OrderLineItemID: '110-1' }, { OrderLineItemID: '110-2' }],
  },
};

export const TRADING_ACCOUNT_CALLS: TradingCallExample[] = [
  {
    toolName: 'ebay_add_order',
    toolArguments: { order: COMBINED_ORDER },
    callName: 'AddOrder',
    sentFields: { Order: COMBINED_ORDER },
  },
  {
    toolName: 'ebay_complete_sale',
    toolArguments: {
      itemId: '110',
      transactionId: '220',
      orderId: '12-34',
      orderLineItemId: '110-220',
      paid: true,
      shipped: true,
      shipment: {
        ShipmentTrackingDetails: {
          ShippingCarrierUsed: 'USPS',
          ShipmentTrackingNumber: 'TRACK1',
        },
      },
      feedbackInfo: { CommentType: 'Positive', TargetUser: 'buyer_one' },
    },
    callName: 'CompleteSale',
    sentFields: {
      ItemID: '110',
      TransactionID: '220',
      OrderID: '12-34',
      OrderLineItemID: '110-220',
      Paid: 'true',
      Shipped: 'true',
      Shipment: {
        ShipmentTrackingDetails: {
          ShippingCarrierUsed: 'USPS',
          ShipmentTrackingNumber: 'TRACK1',
        },
      },
      FeedbackInfo: { CommentType: 'Positive', TargetUser: 'buyer_one' },
    },
  },
  {
    toolName: 'ebay_trading_get_orders',
    toolArguments: {
      orderIds: ['12-34', '56-78'],
      orderRole: 'Buyer',
      orderStatus: 'Completed',
      numberOfDays: 7,
      listingType: 'Chinese',
    },
    callName: 'GetOrders',
    sentFields: {
      OrderIDArray: { OrderID: ['12-34', '56-78'] },
      NumberOfDays: '7',
      OrderRole: 'Buyer',
      OrderStatus: 'Completed',
      ListingType: 'Chinese',
      Pagination: { EntriesPerPage: '25', PageNumber: '1' },
    },
  },
  {
    toolName: 'ebay_get_seller_transactions',
    toolArguments: {
      numberOfDays: 10,
      skus: ['SKU-1', 'SKU-2'],
      includeContainingOrder: true,
      moreFields: { IncludeCodiceFiscale: true },
    },
    callName: 'GetSellerTransactions',
    sentFields: {
      IncludeCodiceFiscale: 'true',
      NumberOfDays: '10',
      SKUArray: { SKU: ['SKU-1', 'SKU-2'] },
      IncludeContainingOrder: 'true',
      Pagination: { EntriesPerPage: '25', PageNumber: '1' },
    },
  },
  {
    toolName: 'ebay_send_invoice',
    toolArguments: {
      orderId: '12-34',
      checkoutInstructions: 'Thank you',
      emailCopyToSeller: true,
      moreFields: { PaymentMethods: 'CashOnPickup' },
    },
    callName: 'SendInvoice',
    sentFields: {
      PaymentMethods: 'CashOnPickup',
      OrderID: '12-34',
      CheckoutInstructions: 'Thank you',
      EmailCopyToSeller: 'true',
    },
  },
  {
    toolName: 'ebay_get_account',
    toolArguments: {
      accountHistorySelection: 'BetweenSpecifiedDates',
      beginDate: '2026-11-01',
      endDate: '2026-11-30',
    },
    callName: 'GetAccount',
    sentFields: {
      AccountHistorySelection: 'BetweenSpecifiedDates',
      BeginDate: '2026-11-01',
      EndDate: '2026-11-30',
      Pagination: { EntriesPerPage: '500', PageNumber: '1' },
    },
  },
  {
    toolName: 'ebay_trading_get_user',
    toolArguments: { userId: 'buyer_one', itemId: '110' },
    callName: 'GetUser',
    sentFields: { UserID: 'buyer_one', ItemID: '110' },
  },
  {
    toolName: 'ebay_get_user_contact_details',
    toolArguments: {
      itemId: '110',
      contactId: 'buyer_one',
      requesterId: 'seller_one',
    },
    callName: 'GetUserContactDetails',
    sentFields: {
      ItemID: '110',
      ContactID: 'buyer_one',
      RequesterID: 'seller_one',
    },
  },
  {
    toolName: 'ebay_trading_get_user_preferences',
    toolArguments: {
      showPreferences: { ShowSellerPaymentPreferences: true },
    },
    callName: 'GetUserPreferences',
    sentFields: { ShowSellerPaymentPreferences: 'true' },
  },
  {
    toolName: 'ebay_trading_set_user_preferences',
    toolArguments: { preferences: { OutOfStockControlPreference: true } },
    callName: 'SetUserPreferences',
    sentFields: { OutOfStockControlPreference: 'true' },
  },
  {
    toolName: 'ebay_get_tax_table',
    toolArguments: {},
    callName: 'GetTaxTable',
    sentFields: { DetailLevel: 'ReturnAll' },
  },
  {
    toolName: 'ebay_set_tax_table',
    toolArguments: {
      taxTable: {
        TaxJurisdiction: { JurisdictionID: 'CA', SalesTaxPercent: 7.25 },
      },
    },
    callName: 'SetTaxTable',
    sentFields: {
      TaxTable: {
        TaxJurisdiction: { JurisdictionID: 'CA', SalesTaxPercent: '7.25' },
      },
    },
  },
  {
    toolName: 'ebay_get_shipping_discount_profiles',
    toolArguments: {},
    callName: 'GetShippingDiscountProfiles',
    sentFields: {},
  },
  {
    toolName: 'ebay_set_shipping_discount_profiles',
    toolArguments: {
      modifyActionCode: 'Add',
      combinedDuration: 'Days_7',
      currencyId: 'USD',
      discounts: {
        FlatShippingDiscount: { DiscountName: 'EachAdditionalAmount' },
      },
    },
    callName: 'SetShippingDiscountProfiles',
    sentFields: {
      FlatShippingDiscount: { DiscountName: 'EachAdditionalAmount' },
      ModifyActionCode: 'Add',
      CombinedDuration: 'Days_7',
      CurrencyID: 'USD',
    },
  },
  {
    toolName: 'ebay_get_my_ebay_buying',
    toolArguments: { lists: { WatchList: { Include: true } } },
    callName: 'GetMyeBayBuying',
    sentFields: { WatchList: { Include: 'true' } },
  },
  {
    toolName: 'ebay_get_bidder_list',
    toolArguments: { activeItemsOnly: true, granularityLevel: 'Fine' },
    callName: 'GetBidderList',
    sentFields: { ActiveItemsOnly: 'true', GranularityLevel: 'Fine' },
  },
  {
    toolName: 'ebay_trading_add_to_watch_list',
    toolArguments: { itemIds: ['110', '111'] },
    callName: 'AddToWatchList',
    sentFields: { ItemID: ['110', '111'] },
  },
  {
    toolName: 'ebay_trading_remove_from_watch_list',
    toolArguments: { removeAllItems: true },
    callName: 'RemoveFromWatchList',
    sentFields: { RemoveAllItems: 'true' },
  },
  {
    toolName: 'ebay_set_user_notes',
    toolArguments: {
      action: 'AddOrUpdate',
      noteText: 'Ship Monday',
      itemId: '110',
      transactionId: '220',
    },
    callName: 'SetUserNotes',
    sentFields: {
      Action: 'AddOrUpdate',
      NoteText: 'Ship Monday',
      ItemID: '110',
      TransactionID: '220',
    },
  },
  {
    toolName: 'ebay_place_offer',
    toolArguments: {
      itemId: '110',
      action: 'Offer',
      maxBid: { amount: '12.50', currency: 'USD' },
      quantity: 1,
      message: 'Would you take this?',
      endUserIp: '203.0.113.7',
      affiliateTrackingDetails: { TrackingID: 'campaign-1' },
    },
    callName: 'PlaceOffer',
    sentFields: {
      ItemID: '110',
      Offer: {
        Action: 'Offer',
        MaxBid: { '#text': '12.50', '@_currencyID': 'USD' },
        Quantity: '1',
        Message: 'Would you take this?',
      },
      EndUserIP: '203.0.113.7',
      AffiliateTrackingDetails: { TrackingID: 'campaign-1' },
    },
  },
  {
    toolName: 'ebay_get_session_id',
    toolArguments: { ruName: 'Example-RuName' },
    callName: 'GetSessionID',
    sentFields: { RuName: 'Example-RuName' },
  },
  {
    toolName: 'ebay_confirm_identity',
    toolArguments: { sessionId: 'session-1' },
    callName: 'ConfirmIdentity',
    sentFields: { SessionID: 'session-1' },
  },
  {
    toolName: 'ebay_fetch_token',
    toolArguments: { secretId: 'example-secret-id', username: 'seller_one' },
    callName: 'FetchToken',
    sentFields: {
      RequesterCredentials: { Username: 'seller_one' },
      SecretID: 'example-secret-id',
    },
  },
  {
    toolName: 'ebay_get_token_status',
    toolArguments: { authToken: 'example-auth-token' },
    callName: 'GetTokenStatus',
    sentFields: {
      RequesterCredentials: { eBayAuthToken: 'example-auth-token' },
    },
  },
  {
    toolName: 'ebay_revoke_token',
    toolArguments: {
      authToken: 'example-auth-token',
      unsubscribeNotification: true,
    },
    callName: 'RevokeToken',
    sentFields: {
      RequesterCredentials: { eBayAuthToken: 'example-auth-token' },
      UnsubscribeNotification: 'true',
    },
  },
];
