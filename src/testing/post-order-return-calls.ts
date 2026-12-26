import type { RestCallExample } from './older-api-calls.js';

const BASE_ADDRESS = 'https://api.sandbox.ebay.com/post-order/v2';

const NOTE = { content: 'Thanks.' };

const DATE_TIME = { value: '2026-01-31T10:00:00.000Z' };

const AMOUNT = { value: 5, currency: 'USD' };

export const POST_ORDER_RETURN_CALLS: RestCallExample[] = [
  {
    toolName: 'ebay_create_return_request',
    toolArguments: {
      returnRequest: { itemId: '1', transactionId: '2' },
      draftId: '7',
      fieldgroups: 'FULL',
    },
    sentCall: `POST ${BASE_ADDRESS}/return?fieldgroups=FULL`,
    sentDocument: {
      returnRequest: { itemId: '1', transactionId: '2' },
      draftId: '7',
    },
  },
  {
    toolName: 'ebay_get_return',
    toolArguments: { returnId: '5', fieldgroups: 'SUMMARY' },
    sentCall: `GET ${BASE_ADDRESS}/return/5?fieldgroups=SUMMARY`,
    sentDocument: null,
  },
  {
    toolName: 'ebay_search_returns',
    toolArguments: {
      returnId: '5',
      orderId: '6',
      itemId: '1',
      transactionId: '2',
      returnState: 'ALL_OPEN',
      states: 'CLOSED',
      role: 'SELLER',
      creationDateRangeFrom: '2026-01-01',
      creationDateRangeTo: '2026-01-31',
      sort: 'RETURN_ID',
      limit: 10,
      offset: 20,
    },
    sentCall: `GET ${BASE_ADDRESS}/return/search?return_id=5&order_id=6&item_id=1&transaction_id=2&return_state=ALL_OPEN&states=CLOSED&role=SELLER&creation_date_range_from=2026-01-01&creation_date_range_to=2026-01-31&sort=RETURN_ID&limit=10&offset=20`,
    sentDocument: null,
  },
  {
    toolName: 'ebay_escalate_return',
    toolArguments: { returnId: '5', reason: 'OTHER', comments: NOTE },
    sentCall: `POST ${BASE_ADDRESS}/return/5/escalate`,
    sentDocument: { reason: 'OTHER', comments: NOTE },
  },
  {
    toolName: 'ebay_process_return_request',
    toolArguments: {
      returnId: '5',
      decision: 'OFFER_PARTIAL_REFUND',
      comments: NOTE,
      keepOriginalItem: true,
      partialRefundAmount: AMOUNT,
      rmaNumber: 'RMA1',
      rmaProvided: true,
    },
    sentCall: `POST ${BASE_ADDRESS}/return/5/decide`,
    sentDocument: {
      decision: 'OFFER_PARTIAL_REFUND',
      comments: NOTE,
      keepOriginalItem: true,
      partialRefundAmount: AMOUNT,
      RMANumber: 'RMA1',
      rMAProvided: true,
    },
  },
  {
    toolName: 'ebay_mark_return_item_received',
    toolArguments: { returnId: '5', comments: NOTE },
    sentCall: `POST ${BASE_ADDRESS}/return/5/mark_as_received`,
    sentDocument: { comments: NOTE },
  },
  {
    toolName: 'ebay_issue_return_refund',
    toolArguments: {
      returnId: '5',
      refundDetail: { totalAmount: AMOUNT },
      comments: NOTE,
      relistItem: true,
    },
    sentCall: `POST ${BASE_ADDRESS}/return/5/issue_refund`,
    sentDocument: {
      refundDetail: { totalAmount: AMOUNT },
      comments: NOTE,
      relistItem: true,
    },
  },
  {
    toolName: 'ebay_get_shipment_tracking_info',
    toolArguments: {
      returnId: '5',
      carrierUsed: 'USPS',
      trackingNumber: '9400',
    },
    sentCall: `GET ${BASE_ADDRESS}/return/5/tracking?carrier_used=USPS&tracking_number=9400`,
    sentDocument: null,
  },
  {
    toolName: 'ebay_post_order_send_return_message',
    toolArguments: { returnId: '5', message: NOTE },
    sentCall: `POST ${BASE_ADDRESS}/return/5/send_message`,
    sentDocument: { message: NOTE },
  },
  {
    toolName: 'ebay_add_shipping_label_info',
    toolArguments: {
      returnId: '5',
      labelAction: 'MARK_AS_SENT',
      carrierEnum: 'USPS',
      carrierName: 'USPS',
      trackingNumber: '9400',
      fileId: '8',
      forwardShippingLabelProvided: true,
      labelSentDate: DATE_TIME,
      noLabelReason: 'OTHER',
      returnLabelCost: AMOUNT,
      comments: NOTE,
    },
    sentCall: `POST ${BASE_ADDRESS}/return/5/add_shipping_label`,
    sentDocument: {
      labelAction: 'MARK_AS_SENT',
      carrierEnum: 'USPS',
      carrierName: 'USPS',
      trackingNumber: '9400',
      fileId: '8',
      forwardShippingLabelProvided: true,
      labelSentDate: DATE_TIME,
      noLabelReason: 'OTHER',
      returnLabelCost: AMOUNT,
      comments: NOTE,
    },
  },
  {
    toolName: 'ebay_upload_return_file',
    toolArguments: {
      returnId: '5',
      data: 'aGVsbG8=',
      filePurpose: 'A_FILE_PURPOSE',
      fileName: 'photo.png',
    },
    sentCall: `POST ${BASE_ADDRESS}/return/5/file/upload`,
    sentDocument: {
      data: 'aGVsbG8=',
      filePurpose: 'A_FILE_PURPOSE',
      fileName: 'photo.png',
    },
  },
  {
    toolName: 'ebay_get_return_files',
    toolArguments: { returnId: '5' },
    sentCall: `GET ${BASE_ADDRESS}/return/5/files`,
    sentDocument: null,
  },
  {
    toolName: 'ebay_get_return_preferences',
    toolArguments: {},
    sentCall: `GET ${BASE_ADDRESS}/return/preference`,
    sentDocument: null,
  },
  {
    toolName: 'ebay_set_return_preferences',
    toolArguments: { rmaRequired: true },
    sentCall: `POST ${BASE_ADDRESS}/return/preference`,
    sentDocument: { rmaRequired: true },
  },
];
