import type { RestCallExample } from './older-api-calls.js';

const BASE_ADDRESS = 'https://api.sandbox.ebay.com/post-order/v2';

const NOTE = { content: 'Thanks.' };

const DATE_TIME = { value: '2026-01-31T10:00:00.000Z' };

export const POST_ORDER_CALLS: RestCallExample[] = [
  {
    toolName: 'ebay_send_inquiry_message',
    toolArguments: { inquiryId: '5', message: NOTE },
    sentCall: `POST ${BASE_ADDRESS}/inquiry/5/send_message`,
    sentDocument: { message: NOTE },
  },
  {
    toolName: 'ebay_escalate_inquiry',
    toolArguments: {
      inquiryId: '5',
      comments: NOTE,
      escalateInquiryReason: 'OTHERS',
    },
    sentCall: `POST ${BASE_ADDRESS}/inquiry/5/escalate`,
    sentDocument: { comments: NOTE, escalateInquiryReason: 'OTHERS' },
  },
  {
    toolName: 'ebay_get_inquiry',
    toolArguments: { inquiryId: '5' },
    sentCall: `GET ${BASE_ADDRESS}/inquiry/5`,
    sentDocument: null,
  },
  {
    toolName: 'ebay_issue_inquiry_refund',
    toolArguments: { inquiryId: '5', comments: NOTE },
    sentCall: `POST ${BASE_ADDRESS}/inquiry/5/issue_refund`,
    sentDocument: { comments: NOTE },
  },
  {
    toolName: 'ebay_provide_inquiry_shipment_info',
    toolArguments: {
      inquiryId: '5',
      shippingCarrierName: 'USPS',
      trackingNumber: '9400',
      shippingDate: DATE_TIME,
      shippedWithTracking: true,
      proofOfShipmentUploaded: false,
      sellerComments: NOTE,
    },
    sentCall: `POST ${BASE_ADDRESS}/inquiry/5/provide_shipment_info`,
    sentDocument: {
      shippingCarrierName: 'USPS',
      trackingNumber: '9400',
      shippingDate: DATE_TIME,
      shippedWithTracking: true,
      proofOfShipmentUploaded: false,
      sellerComments: NOTE,
    },
  },
  {
    toolName: 'ebay_search_inquiries',
    toolArguments: {
      orderId: '6',
      itemId: '1',
      transactionId: '2',
      inquiryStatus: 'OPEN',
      inquiryCreationDateRangeFrom: '2026-01-01',
      inquiryCreationDateRangeTo: '2026-01-31',
      sort: 'Descending',
      limit: 10,
      offset: 20,
    },
    sentCall: `GET ${BASE_ADDRESS}/inquiry/search?order_id=6&item_id=1&transaction_id=2&inquiry_status=OPEN&inquiry_creation_date_range_from=2026-01-01&inquiry_creation_date_range_to=2026-01-31&sort=Descending&limit=10&offset=20`,
    sentDocument: null,
  },
  {
    toolName: 'ebay_check_cancellation_eligibility',
    toolArguments: { legacyOrderId: '6' },
    sentCall: `POST ${BASE_ADDRESS}/cancellation/check_eligibility`,
    sentDocument: { legacyOrderId: '6' },
  },
  {
    toolName: 'ebay_get_cancellation',
    toolArguments: { cancelId: '5', fieldgroups: 'FULL' },
    sentCall: `GET ${BASE_ADDRESS}/cancellation/5?fieldgroups=FULL`,
    sentDocument: null,
  },
  {
    toolName: 'ebay_create_cancellation_request',
    toolArguments: {
      legacyOrderId: '6',
      cancelReason: 'OUT_OF_STOCK_OR_CANNOT_FULFILL',
      buyerPaid: true,
      buyerPaidDate: DATE_TIME,
      relistLineItem: [{ itemId: 1, transactionId: 2, quantity: 1 }],
    },
    sentCall: `POST ${BASE_ADDRESS}/cancellation`,
    sentDocument: {
      legacyOrderId: '6',
      cancelReason: 'OUT_OF_STOCK_OR_CANNOT_FULFILL',
      buyerPaid: true,
      buyerPaidDate: DATE_TIME,
      relistLineItem: [{ itemId: 1, transactionId: 2, quantity: 1 }],
    },
  },
  {
    toolName: 'ebay_search_cancellations',
    toolArguments: {
      cancelId: '5',
      legacyOrderId: '6',
      itemId: '1',
      transactionId: '2',
      creationDateRangeFrom: '2026-01-01',
      creationDateRangeTo: '2026-01-31',
      role: 'BUYER',
      sort: 'CANCEL_ID',
      limit: 10,
      offset: 20,
    },
    sentCall: `GET ${BASE_ADDRESS}/cancellation/search?cancel_id=5&legacy_order_id=6&item_id=1&transaction_id=2&creation_date_range_from=2026-01-01&creation_date_range_to=2026-01-31&role=BUYER&sort=CANCEL_ID&limit=10&offset=20`,
    sentDocument: null,
  },
  {
    toolName: 'ebay_approve_cancellation',
    toolArguments: { cancelId: '5' },
    sentCall: `POST ${BASE_ADDRESS}/cancellation/5/approve`,
    sentDocument: null,
  },
  {
    toolName: 'ebay_reject_cancellation',
    toolArguments: {
      cancelId: '5',
      shipmentDate: DATE_TIME,
      trackingNumber: '9400',
    },
    sentCall: `POST ${BASE_ADDRESS}/cancellation/5/reject`,
    sentDocument: { shipmentDate: DATE_TIME, trackingNumber: '9400' },
  },
  {
    toolName: 'ebay_appeal_case_decision',
    toolArguments: { caseId: '5', comments: NOTE },
    sentCall: `POST ${BASE_ADDRESS}/casemanagement/5/appeal`,
    sentDocument: { comments: NOTE },
  },
  {
    toolName: 'ebay_get_case',
    toolArguments: { caseId: '5' },
    sentCall: `GET ${BASE_ADDRESS}/casemanagement/5`,
    sentDocument: null,
  },
  {
    toolName: 'ebay_search_cases',
    toolArguments: {
      orderId: '6',
      itemId: '1',
      transactionId: '2',
      returnId: '5',
      caseStatusFilter: 'OPEN',
      caseCreationDateRangeFrom: '2026-01-01',
      caseCreationDateRangeTo: '2026-01-31',
      sort: 'Descending',
      limit: 10,
      offset: 20,
    },
    sentCall: `GET ${BASE_ADDRESS}/casemanagement/search?order_id=6&item_id=1&transaction_id=2&return_id=5&case_status_filter=OPEN&case_creation_date_range_from=2026-01-01&case_creation_date_range_to=2026-01-31&sort=Descending&limit=10&offset=20`,
    sentDocument: null,
  },
];
