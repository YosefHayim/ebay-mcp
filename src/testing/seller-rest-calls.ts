/** The newer REST calls outside checkout, with the exact address and JSON eBay must get. */
import type { RestCallExample } from './rest-calls.js';

const videoAdsOn = {
  listingId: '110123456789',
  videoAdsPreferences: { videoAdsEnabled: true },
};
const extraPackage = {
  trackingNumber: '9400100000000000000000',
  shippingCarrierCode: 'USPS',
  lineItems: [{ lineItemId: '10', quantity: 1 }],
};
const violationReport = {
  reportType: 'LISTING',
  reportViolations: [{ itemId: '110123456789', veroReasonCodeId: '9037' }],
};

export const SELLER_REST_CALLS: RestCallExample[] = [
  {
    toolName: 'ebay_upsert_video_ads_preferences',
    toolArguments: { campaignId: 'campaign-1', ...videoAdsOn },
    sentCall:
      'PUT https://api.sandbox.ebay.com/sell/marketing/v1/ad_campaign/campaign-1/upsert_video_ads_preferences',
    sentDocument: videoAdsOn,
  },
  {
    toolName: 'ebay_bulk_upsert_video_ads_preferences',
    toolArguments: { campaignId: 'campaign-1', requests: [videoAdsOn] },
    sentCall:
      'PUT https://api.sandbox.ebay.com/sell/marketing/v1/ad_campaign/campaign-1/bulk_upsert_video_ads_preferences',
    sentDocument: { requests: [videoAdsOn] },
  },
  {
    toolName: 'ebay_get_seller_promotional_offers',
    toolArguments: {},
    sentCall:
      'GET https://api.sandbox.ebay.com/sell/marketing/v1/seller_promotional_offers',
    sentDocument: null,
  },
  {
    toolName: 'ebay_activate_promotion',
    toolArguments: { promotionId: 'promotion-1', promotionHash: 'hash-1' },
    sentCall:
      'POST https://api.sandbox.ebay.com/sell/marketing/v1/seller_promotional_offers/activate_promotion',
    sentDocument: { promotionId: 'promotion-1', promotionHash: 'hash-1' },
  },
  {
    toolName: 'ebay_create_additional_shipping_fulfillment',
    toolArguments: {
      orderId: '12-34567-89012',
      shippingTrackingDetails: extraPackage,
    },
    sentCall:
      'POST https://api.sandbox.ebay.com/sell/fulfillment/v1/order/12-34567-89012/shipping_fulfillment/create_additional',
    sentDocument: extraPackage,
  },
  {
    toolName: 'ebay_get_minimum_listing_price_policies',
    toolArguments: { marketplaceId: 'EBAY_US' },
    sentCall:
      'GET https://api.sandbox.ebay.com/sell/metadata/v1/marketplace/EBAY_US/get_minimum_listing_price_policies',
    sentDocument: null,
  },
  {
    toolName: 'ebay_get_cpsc_profiles',
    toolArguments: { limit: '5', offset: '10' },
    sentCall:
      'GET https://api.sandbox.ebay.com/sell/edelivery_international_shipping/v1/cpsc_profiles?limit=5&offset=10',
    sentDocument: null,
  },
  {
    toolName: 'ebay_get_most_watched_items',
    toolArguments: { categoryId: '267', maxResults: '5' },
    sentCall:
      'GET https://api.sandbox.ebay.com/buy/marketing/v1/most_watched_items?category_id=267&max_results=5',
    sentDocument: null,
  },
  {
    toolName: 'ebay_get_similar_items',
    toolArguments: {
      itemId: '110123456789',
      buyingOption: 'FIXED_PRICE',
      excludedCategoryIds: '267',
      maxResults: '5',
    },
    sentCall:
      'GET https://api.sandbox.ebay.com/buy/marketing/v1/similar_items?item_id=110123456789&buying_option=FIXED_PRICE&excluded_category_ids=267&max_results=5',
    sentDocument: null,
  },
  {
    toolName: 'ebay_get_vero_reason_codes',
    toolArguments: {},
    sentCall:
      'GET https://api.sandbox.ebay.com/commerce/vero/v2/vero_reason_code',
    sentDocument: null,
  },
  {
    toolName: 'ebay_report_vero_violations',
    toolArguments: { reportVeroViolationRequest: violationReport },
    sentCall:
      'POST https://api.sandbox.ebay.com/commerce/vero/v2/report_vero_violations',
    sentDocument: violationReport,
  },
  {
    toolName: 'ebay_get_vero_report',
    toolArguments: { veroReportId: 'report-1', includeReportDetails: 'true' },
    sentCall:
      'GET https://api.sandbox.ebay.com/commerce/vero/v2/vero_report/report-1?include_report_details=true',
    sentDocument: null,
  },
  {
    toolName: 'ebay_get_vero_report_items',
    toolArguments: { itemId: '110123456789', limit: '5' },
    sentCall:
      'GET https://api.sandbox.ebay.com/commerce/vero/v2/vero_report_items?item_id=110123456789&limit=5',
    sentDocument: null,
  },
  {
    toolName: 'ebay_create_signing_key',
    toolArguments: { signingKeyCipher: 'ED25519' },
    sentCall:
      'POST https://apiz.sandbox.ebay.com/developer/key_management/v1/signing_key',
    sentDocument: { signingKeyCipher: 'ED25519' },
  },
];
