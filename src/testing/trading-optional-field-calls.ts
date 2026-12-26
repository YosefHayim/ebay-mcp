import type { TradingCallExample } from './trading-call-example.js';

const FROM_TIME = '2026-01-01T00:00:00.000Z';
const TO_TIME = '2026-01-20T00:00:00.000Z';
const SECOND_PAGE = { pageNumber: 2, entriesPerPage: 10 };
const SENT_SECOND_PAGE = { EntriesPerPage: '10', PageNumber: '2' };
const MEDIUM_SIZE = { NameValueList: { Name: 'Size', Value: 'M' } };
const MEDIUM_SHIRT = { ItemID: '110', VariationSpecifics: MEDIUM_SIZE };

/** Second examples, for the optional fields the first example of a tool leaves out. */
export const TRADING_OPTIONAL_FIELD_CALLS: TradingCallExample[] = [
  {
    toolName: 'ebay_trading_get_orders',
    toolArguments: {
      createTimeFrom: FROM_TIME,
      createTimeTo: TO_TIME,
      sortingOrder: 'Descending',
      includeFinalValueFee: true,
      ...SECOND_PAGE,
    },
    callName: 'GetOrders',
    sentFields: {
      CreateTimeFrom: FROM_TIME,
      CreateTimeTo: TO_TIME,
      SortingOrder: 'Descending',
      IncludeFinalValueFee: 'true',
      Pagination: SENT_SECOND_PAGE,
    },
  },
  {
    toolName: 'ebay_trading_get_orders',
    toolArguments: { modTimeFrom: FROM_TIME, modTimeTo: TO_TIME },
    callName: 'GetOrders',
    sentFields: {
      ModTimeFrom: FROM_TIME,
      ModTimeTo: TO_TIME,
      Pagination: { EntriesPerPage: '25', PageNumber: '1' },
    },
  },
  {
    toolName: 'ebay_get_seller_transactions',
    toolArguments: {
      modTimeFrom: FROM_TIME,
      modTimeTo: TO_TIME,
      includeFinalValueFee: true,
      ...SECOND_PAGE,
    },
    callName: 'GetSellerTransactions',
    sentFields: {
      ModTimeFrom: FROM_TIME,
      ModTimeTo: TO_TIME,
      IncludeFinalValueFee: 'true',
      Pagination: SENT_SECOND_PAGE,
    },
  },
  {
    toolName: 'ebay_send_invoice',
    toolArguments: {
      itemId: '110',
      transactionId: '220',
      orderLineItemId: '110-220',
    },
    callName: 'SendInvoice',
    sentFields: {
      ItemID: '110',
      TransactionID: '220',
      OrderLineItemID: '110-220',
    },
  },
  {
    toolName: 'ebay_add_member_message_aaq_to_partner',
    toolArguments: {
      itemId: '110',
      recipientId: 'test_buyer',
      questionType: 'Shipping',
      subject: 'Your order',
      messageBody: 'It ships today.',
      messageMedia: [
        { MediaURL: 'https://i.ebayimg.com/a.jpg', MediaName: 'front' },
      ],
    },
    callName: 'AddMemberMessageAAQToPartner',
    sentFields: {
      ItemID: '110',
      MemberMessage: {
        QuestionType: 'Shipping',
        RecipientID: 'test_buyer',
        Subject: 'Your order',
        Body: 'It ships today.',
        MessageMedia: {
          MediaURL: 'https://i.ebayimg.com/a.jpg',
          MediaName: 'front',
        },
      },
    },
  },
  {
    toolName: 'ebay_add_member_message_rtq',
    toolArguments: {
      itemId: '110',
      recipientId: 'test_buyer',
      parentMessageId: '5001',
      messageBody: 'Yes, it is new.',
      emailCopyToSender: true,
    },
    callName: 'AddMemberMessageRTQ',
    sentFields: {
      ItemID: '110',
      MemberMessage: {
        RecipientID: 'test_buyer',
        ParentMessageID: '5001',
        Body: 'Yes, it is new.',
        EmailCopyToSender: 'true',
      },
    },
  },
  {
    toolName: 'ebay_get_member_messages',
    toolArguments: {
      mailMessageType: 'AskSellerQuestion',
      displayToPublic: true,
      memberMessageId: '5001',
      ...SECOND_PAGE,
    },
    callName: 'GetMemberMessages',
    sentFields: {
      MailMessageType: 'AskSellerQuestion',
      DisplayToPublic: 'true',
      MemberMessageID: '5001',
      Pagination: SENT_SECOND_PAGE,
    },
  },
  {
    toolName: 'ebay_get_my_messages',
    toolArguments: {
      detailLevel: 'ReturnHeaders',
      externalMessageIds: ['7001'],
      startTime: FROM_TIME,
      endTime: TO_TIME,
      includeHighPriorityMessageOnly: true,
      ...SECOND_PAGE,
    },
    callName: 'GetMyMessages',
    sentFields: {
      DetailLevel: 'ReturnHeaders',
      ExternalMessageIDs: { ExternalMessageID: '7001' },
      StartTime: FROM_TIME,
      EndTime: TO_TIME,
      IncludeHighPriorityMessageOnly: 'true',
      Pagination: SENT_SECOND_PAGE,
    },
  },
  {
    toolName: 'ebay_set_message_preferences',
    toolArguments: { resetDefaultSubjects: true },
    callName: 'SetMessagePreferences',
    sentFields: { ASQPreferences: { ResetDefaultSubjects: 'true' } },
  },
  {
    toolName: 'ebay_trading_get_feedback',
    toolArguments: {
      feedbackId: '8001',
      itemId: '110',
      transactionId: '220',
      orderLineItemId: '110-220',
      ...SECOND_PAGE,
    },
    callName: 'GetFeedback',
    sentFields: {
      DetailLevel: 'ReturnAll',
      FeedbackID: '8001',
      ItemID: '110',
      TransactionID: '220',
      OrderLineItemID: '110-220',
      Pagination: SENT_SECOND_PAGE,
    },
  },
  {
    toolName: 'ebay_trading_leave_feedback',
    toolArguments: {
      commentType: 'Positive',
      commentText: 'Fast delivery.',
      targetUser: 'test_seller',
      orderLineItemId: '110-220',
      moreFields: { ItemDeliveredWithinEDD: true },
    },
    callName: 'LeaveFeedback',
    sentFields: {
      CommentType: 'Positive',
      CommentText: 'Fast delivery.',
      TargetUser: 'test_seller',
      OrderLineItemID: '110-220',
      ItemDeliveredWithinEDD: 'true',
    },
  },
  {
    toolName: 'ebay_trading_respond_to_feedback',
    toolArguments: {
      targetUserId: 'test_buyer',
      responseType: 'Reply',
      responseText: 'Thank you.',
      itemId: '110',
      transactionId: '220',
      orderLineItemId: '110-220',
    },
    callName: 'RespondToFeedback',
    sentFields: {
      TargetUserID: 'test_buyer',
      ResponseType: 'Reply',
      ResponseText: 'Thank you.',
      ItemID: '110',
      TransactionID: '220',
      OrderLineItemID: '110-220',
    },
  },
  {
    toolName: 'ebay_get_account',
    toolArguments: {
      accountHistorySelection: 'OrderId',
      orderId: '12-34',
      itemId: '110',
      moreFields: { ExcludeSummary: true },
      ...SECOND_PAGE,
    },
    callName: 'GetAccount',
    sentFields: {
      AccountHistorySelection: 'OrderId',
      OrderID: '12-34',
      ItemID: '110',
      ExcludeSummary: 'true',
      Pagination: SENT_SECOND_PAGE,
    },
  },
  {
    toolName: 'ebay_trading_get_user',
    toolArguments: { includeFeatureEligibility: true },
    callName: 'GetUser',
    sentFields: { IncludeFeatureEligibility: 'true' },
  },
  {
    toolName: 'ebay_set_notification_preferences',
    toolArguments: { moreFields: { DeliveryURLName: 'main' } },
    callName: 'SetNotificationPreferences',
    sentFields: { DeliveryURLName: 'main' },
  },
  {
    toolName: 'ebay_get_bidder_list',
    toolArguments: {
      endTimeFrom: FROM_TIME,
      endTimeTo: TO_TIME,
      userId: 'test_bidder',
    },
    callName: 'GetBidderList',
    sentFields: {
      EndTimeFrom: FROM_TIME,
      EndTimeTo: TO_TIME,
      UserID: 'test_bidder',
    },
  },
  {
    toolName: 'ebay_trading_add_to_watch_list',
    toolArguments: { variationKeys: [MEDIUM_SHIRT] },
    callName: 'AddToWatchList',
    sentFields: { VariationKey: MEDIUM_SHIRT },
  },
  {
    toolName: 'ebay_trading_remove_from_watch_list',
    toolArguments: { itemIds: ['110'] },
    callName: 'RemoveFromWatchList',
    sentFields: { ItemID: '110' },
  },
  {
    toolName: 'ebay_trading_remove_from_watch_list',
    toolArguments: { variationKeys: [MEDIUM_SHIRT] },
    callName: 'RemoveFromWatchList',
    sentFields: { VariationKey: MEDIUM_SHIRT },
  },
  {
    toolName: 'ebay_set_user_notes',
    toolArguments: {
      action: 'Delete',
      orderLineItemId: '110-220',
      sku: 'SHIRT-M',
      variationSpecifics: MEDIUM_SIZE,
    },
    callName: 'SetUserNotes',
    sentFields: {
      Action: 'Delete',
      OrderLineItemID: '110-220',
      SKU: 'SHIRT-M',
      VariationSpecifics: MEDIUM_SIZE,
    },
  },
  {
    toolName: 'ebay_place_offer',
    toolArguments: {
      itemId: '110',
      action: 'Accept',
      maxBid: { amount: '12.50', currency: 'USD' },
      quantity: 1,
      endUserIp: '203.0.113.7',
      bestOfferId: '330',
      userConsent: true,
      blockOnWarning: true,
      variationSpecifics: MEDIUM_SIZE,
    },
    callName: 'PlaceOffer',
    sentFields: {
      ItemID: '110',
      Offer: {
        Action: 'Accept',
        MaxBid: { '#text': '12.50', '@_currencyID': 'USD' },
        Quantity: '1',
        BestOfferID: '330',
        UserConsent: 'true',
      },
      EndUserIP: '203.0.113.7',
      BlockOnWarning: 'true',
      VariationSpecifics: MEDIUM_SIZE,
    },
  },
  {
    toolName: 'ebay_add_second_chance_item',
    toolArguments: {
      itemId: '110',
      recipientBidderUserId: 'test_bidder',
      duration: 'Days_1',
    },
    callName: 'AddSecondChanceItem',
    sentFields: {
      ItemID: '110',
      RecipientBidderUserID: 'test_bidder',
      Duration: 'Days_1',
    },
  },
  {
    toolName: 'ebay_verify_add_second_chance_item',
    toolArguments: {
      itemId: '110',
      recipientBidderUserId: 'test_bidder',
      duration: 'Days_1',
    },
    callName: 'VerifyAddSecondChanceItem',
    sentFields: {
      ItemID: '110',
      RecipientBidderUserID: 'test_bidder',
      Duration: 'Days_1',
    },
  },
  {
    toolName: 'ebay_revise_inventory_status',
    toolArguments: { changes: [{ itemId: '110', quantity: 4 }] },
    callName: 'ReviseInventoryStatus',
    sentFields: { InventoryStatus: { ItemID: '110', Quantity: '4' } },
  },
  {
    toolName: 'ebay_fetch_token',
    toolArguments: { sessionId: 'session-1' },
    callName: 'FetchToken',
    sentFields: { SessionID: 'session-1' },
  },
];
