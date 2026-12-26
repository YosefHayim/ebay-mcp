import type { TradingCallExample } from './trading-call-example.js';

export const TRADING_MESSAGE_CALLS: TradingCallExample[] = [
  {
    toolName: 'ebay_add_member_message_aaq_to_partner',
    toolArguments: {
      itemId: '110000000001',
      recipientId: 'test_buyer',
      questionType: 'Shipping',
      subject: 'Your order',
      messageBody: 'It ships today.',
      emailCopyToSender: true,
    },
    callName: 'AddMemberMessageAAQToPartner',
    sentFields: {
      ItemID: '110000000001',
      MemberMessage: {
        QuestionType: 'Shipping',
        RecipientID: 'test_buyer',
        Subject: 'Your order',
        Body: 'It ships today.',
        EmailCopyToSender: 'true',
      },
    },
  },
  {
    toolName: 'ebay_add_member_message_rtq',
    toolArguments: {
      itemId: '110000000001',
      recipientId: 'test_buyer',
      parentMessageId: '5001',
      messageBody: 'Yes, it is new.',
      displayToPublic: true,
      messageMedia: [
        { MediaURL: 'https://i.ebayimg.com/a.jpg', MediaName: 'front' },
      ],
    },
    callName: 'AddMemberMessageRTQ',
    sentFields: {
      ItemID: '110000000001',
      MemberMessage: {
        RecipientID: 'test_buyer',
        ParentMessageID: '5001',
        Body: 'Yes, it is new.',
        DisplayToPublic: 'true',
        MessageMedia: {
          MediaURL: 'https://i.ebayimg.com/a.jpg',
          MediaName: 'front',
        },
      },
    },
  },
  {
    toolName: 'ebay_add_member_messages_aaq_to_bidder',
    toolArguments: {
      messages: [
        {
          correlationId: '1',
          itemId: '110000000001',
          recipientId: 'test_bidder',
          messageBody: 'The auction ends soon.',
        },
      ],
    },
    callName: 'AddMemberMessagesAAQToBidder',
    sentFields: {
      AddMemberMessagesAAQToBidderRequestContainer: {
        CorrelationID: '1',
        ItemID: '110000000001',
        MemberMessage: {
          RecipientID: 'test_bidder',
          Body: 'The auction ends soon.',
        },
      },
    },
  },
  {
    toolName: 'ebay_get_member_messages',
    toolArguments: {
      itemId: '110000000001',
      messageStatus: 'Unanswered',
      startCreationTime: '2026-01-01T00:00:00.000Z',
      endCreationTime: '2026-01-31T00:00:00.000Z',
      senderId: 'test_buyer',
    },
    callName: 'GetMemberMessages',
    sentFields: {
      MailMessageType: 'All',
      ItemID: '110000000001',
      MessageStatus: 'Unanswered',
      StartCreationTime: '2026-01-01T00:00:00.000Z',
      EndCreationTime: '2026-01-31T00:00:00.000Z',
      SenderID: 'test_buyer',
      Pagination: { EntriesPerPage: '25', PageNumber: '1' },
    },
  },
  {
    toolName: 'ebay_get_my_messages',
    toolArguments: {
      detailLevel: 'ReturnMessages',
      messageIds: ['9001', '9002'],
      folderId: 2,
    },
    callName: 'GetMyMessages',
    sentFields: {
      DetailLevel: 'ReturnMessages',
      MessageIDs: { MessageID: ['9001', '9002'] },
      FolderID: '2',
      Pagination: { EntriesPerPage: '25', PageNumber: '1' },
    },
  },
  {
    toolName: 'ebay_revise_my_messages',
    toolArguments: {
      messageIds: ['9001', '9002'],
      read: true,
      flagged: false,
      folderId: 2,
    },
    callName: 'ReviseMyMessages',
    sentFields: {
      MessageIDs: { MessageID: ['9001', '9002'] },
      Read: 'true',
      Flagged: 'false',
      FolderID: '2',
    },
  },
  {
    toolName: 'ebay_revise_my_messages_folders',
    toolArguments: {
      operation: 'Rename',
      folderIds: [2, 3],
      folderNames: ['Returns', 'Offers'],
    },
    callName: 'ReviseMyMessagesFolders',
    sentFields: {
      Operation: 'Rename',
      FolderID: ['2', '3'],
      FolderName: ['Returns', 'Offers'],
    },
  },
  {
    toolName: 'ebay_delete_my_messages',
    toolArguments: { messageIds: ['9001', '9002'] },
    callName: 'DeleteMyMessages',
    sentFields: { MessageIDs: { MessageID: ['9001', '9002'] } },
  },
  {
    toolName: 'ebay_get_message_preferences',
    toolArguments: { sellerId: 'test_seller' },
    callName: 'GetMessagePreferences',
    sentFields: { SellerID: 'test_seller', IncludeASQPreferences: 'true' },
  },
  {
    toolName: 'ebay_set_message_preferences',
    toolArguments: { subjects: ['Sizing', 'Delivery'] },
    callName: 'SetMessagePreferences',
    sentFields: { ASQPreferences: { Subject: ['Sizing', 'Delivery'] } },
  },
  {
    toolName: 'ebay_trading_get_feedback',
    toolArguments: {
      userId: 'test_seller',
      commentTypes: ['Neutral', 'Negative'],
      feedbackType: 'FeedbackReceivedAsSeller',
    },
    callName: 'GetFeedback',
    sentFields: {
      DetailLevel: 'ReturnAll',
      UserID: 'test_seller',
      CommentType: ['Neutral', 'Negative'],
      FeedbackType: 'FeedbackReceivedAsSeller',
      Pagination: { EntriesPerPage: '25', PageNumber: '1' },
    },
  },
  {
    toolName: 'ebay_trading_get_items_awaiting_feedback',
    toolArguments: { sort: 'Title', pageNumber: 2, entriesPerPage: 50 },
    callName: 'GetItemsAwaitingFeedback',
    sentFields: {
      Sort: 'Title',
      Pagination: { EntriesPerPage: '50', PageNumber: '2' },
    },
  },
  {
    toolName: 'ebay_trading_leave_feedback',
    toolArguments: {
      commentType: 'Positive',
      commentText: 'Fast payment.',
      targetUser: 'test_buyer',
      itemId: '110000000001',
      transactionId: '7001',
    },
    callName: 'LeaveFeedback',
    sentFields: {
      CommentType: 'Positive',
      CommentText: 'Fast payment.',
      TargetUser: 'test_buyer',
      ItemID: '110000000001',
      TransactionID: '7001',
    },
  },
  {
    toolName: 'ebay_trading_respond_to_feedback',
    toolArguments: {
      targetUserId: 'test_buyer',
      responseType: 'Reply',
      responseText: 'Thank you.',
      feedbackId: '8001',
    },
    callName: 'RespondToFeedback',
    sentFields: {
      TargetUserID: 'test_buyer',
      ResponseType: 'Reply',
      ResponseText: 'Thank you.',
      FeedbackID: '8001',
    },
  },
  {
    toolName: 'ebay_get_notification_preferences',
    toolArguments: { preferenceLevel: 'User' },
    callName: 'GetNotificationPreferences',
    sentFields: { PreferenceLevel: 'User' },
  },
  {
    toolName: 'ebay_set_notification_preferences',
    toolArguments: {
      applicationDeliveryPreferences: { ApplicationEnable: 'Enable' },
      userDeliveryPreferences: {
        NotificationEnable: { EventType: 'ItemSold', EventEnable: 'Enable' },
      },
    },
    callName: 'SetNotificationPreferences',
    sentFields: {
      ApplicationDeliveryPreferences: { ApplicationEnable: 'Enable' },
      UserDeliveryPreferenceArray: {
        NotificationEnable: { EventType: 'ItemSold', EventEnable: 'Enable' },
      },
    },
  },
  {
    toolName: 'ebay_get_notifications_usage',
    toolArguments: {
      itemId: '110000000001',
      startTime: '2026-01-01T00:00:00.000Z',
      endTime: '2026-01-02T00:00:00.000Z',
    },
    callName: 'GetNotificationsUsage',
    sentFields: {
      ItemID: '110000000001',
      StartTime: '2026-01-01T00:00:00.000Z',
      EndTime: '2026-01-02T00:00:00.000Z',
    },
  },
];
