import { describe, afterEach, expect, test, vi } from 'vitest';
import {
  connectToEbayServer,
  credentials,
  EVERY_DEFAULT_TOOL,
  EVERY_TOOL,
  stubEbayFetch,
} from '../../testing/mcp-connection.js';

describe('eBay MCP server', function describeEbayMcpServer() {
  afterEach(function restoreStubsAfterServerTest() {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  test('searches active listings with an application token and snake case query names', async function searchesListingsWithApplicationToken() {
    const calls = stubEbayFetch({ total: 1, itemSummaries: [] });
    const connection = await connectToEbayServer();

    const callReply = await connection.sendMcpRequest('tools/call', {
      name: 'ebay_search',
      arguments: {
        q: 'iphone 14',
        categoryIds: '9355',
        filter: 'price:[10..50],priceCurrency:USD',
        sort: 'price',
        limit: 20,
        offset: 40,
      },
    });

    const [tokenCall, searchCall] = calls;
    expect(await tokenCall?.text()).toContain('grant_type=client_credentials');
    expect(searchCall?.method).toBe('GET');
    expect(searchCall?.url).toBe(
      'https://api.sandbox.ebay.com/buy/browse/v1/item_summary/search?category_ids=9355&filter=price%3A%5B10..50%5D%2CpriceCurrency%3AUSD&limit=20&offset=40&q=iphone+14&sort=price',
    );
    expect(searchCall?.headers.get('X-EBAY-C-MARKETPLACE-ID')).toBe('EBAY_US');
    expect(callReply).toMatchObject({
      result: {
        content: [
          { type: 'text', text: '{\n  "total": 1,\n  "itemSummaries": []\n}' },
        ],
      },
    });
  });

  interface BuyCallCase {
    toolName: string;
    toolArguments: Record<string, unknown>;
    /** The method and URL eBay should get, such as GET https://api.sandbox.ebay.com/... */
    expectedCall: string;
    /** The JSON document eBay should get, or null when the call sends none. */
    expectedDocument: string | null;
    /** The form the token request sends, which proves the token kind and scope. */
    expectedTokenForm: string;
  }

  const BUY_CALL_CASES: BuyCallCase[] = [
    {
      toolName: 'ebay_get_item',
      toolArguments: { itemId: 'v1|110587051479|0', fieldgroups: 'COMPACT' },
      expectedCall:
        'GET https://api.sandbox.ebay.com/buy/browse/v1/item/v1%7C110587051479%7C0?fieldgroups=COMPACT',
      expectedDocument: null,
      expectedTokenForm:
        'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope',
    },
    {
      toolName: 'ebay_get_item_by_legacy_id',
      toolArguments: { legacyItemId: '110587051479', legacyVariationId: '42' },
      expectedCall:
        'GET https://api.sandbox.ebay.com/buy/browse/v1/item/get_item_by_legacy_id?legacy_item_id=110587051479&legacy_variation_id=42',
      expectedDocument: null,
      expectedTokenForm:
        'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope',
    },
    {
      toolName: 'ebay_get_items_by_item_group',
      toolArguments: { itemGroupId: '110587051479' },
      expectedCall:
        'GET https://api.sandbox.ebay.com/buy/browse/v1/item/get_items_by_item_group?item_group_id=110587051479',
      expectedDocument: null,
      expectedTokenForm:
        'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope',
    },
    {
      toolName: 'ebay_search_by_image',
      toolArguments: {
        limit: 5,
        searchByImageRequest: { image: 'aW1hZ2U=' },
      },
      expectedCall:
        'POST https://api.sandbox.ebay.com/buy/browse/v1/item_summary/search_by_image?limit=5',
      expectedDocument: '{"image":"aW1hZ2U="}',
      expectedTokenForm:
        'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope',
    },
    {
      toolName: 'ebay_check_compatibility',
      toolArguments: {
        itemId: 'v1|110587051479|0',
        compatibilityPayload: {
          compatibilityProperties: [{ name: 'Year', value: '2019' }],
        },
      },
      expectedCall:
        'POST https://api.sandbox.ebay.com/buy/browse/v1/item/v1%7C110587051479%7C0/check_compatibility',
      expectedDocument:
        '{"compatibilityProperties":[{"name":"Year","value":"2019"}]}',
      expectedTokenForm:
        'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope',
    },
    {
      toolName: 'ebay_get_items',
      toolArguments: { itemIds: 'v1|1|0,v1|2|0' },
      expectedCall:
        'GET https://api.sandbox.ebay.com/buy/browse/v1/item/?item_ids=v1%7C1%7C0%2Cv1%7C2%7C0',
      expectedDocument: null,
      expectedTokenForm:
        'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope%2Fbuy.item.bulk',
    },
    {
      toolName: 'ebay_get_product',
      toolArguments: { epid: '249325755' },
      expectedCall:
        'GET https://api.sandbox.ebay.com/commerce/catalog/v1_beta/product/249325755',
      expectedDocument: null,
      expectedTokenForm: 'grant_type=refresh_token&refresh_token=refresh-token',
    },
    {
      toolName: 'ebay_catalog_search',
      toolArguments: { q: 'drone', limit: 5 },
      expectedCall:
        'GET https://api.sandbox.ebay.com/commerce/catalog/v1_beta/product_summary/search?limit=5&q=drone',
      expectedDocument: null,
      expectedTokenForm: 'grant_type=refresh_token&refresh_token=refresh-token',
    },
    {
      toolName: 'ebay_get_merchandised_products',
      toolArguments: { categoryId: '9355', metricName: 'BEST_SELLING' },
      expectedCall:
        'GET https://api.sandbox.ebay.com/buy/marketing/v1/merchandised_product?category_id=9355&metric_name=BEST_SELLING',
      expectedDocument: null,
      expectedTokenForm:
        'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope%2Fbuy.marketing',
    },
    {
      toolName: 'ebay_get_deal_items',
      toolArguments: { categoryIds: '9355', limit: 10 },
      expectedCall:
        'GET https://api.sandbox.ebay.com/buy/deal/v1/deal_item?category_ids=9355&limit=10',
      expectedDocument: null,
      expectedTokenForm:
        'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope%2Fbuy.deal',
    },
    {
      toolName: 'ebay_get_event',
      toolArguments: { eventId: 'event-1' },
      expectedCall:
        'GET https://api.sandbox.ebay.com/buy/deal/v1/event/event-1',
      expectedDocument: null,
      expectedTokenForm:
        'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope%2Fbuy.deal',
    },
    {
      toolName: 'ebay_get_events',
      toolArguments: { limit: 5 },
      expectedCall:
        'GET https://api.sandbox.ebay.com/buy/deal/v1/event?limit=5',
      expectedDocument: null,
      expectedTokenForm:
        'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope%2Fbuy.deal',
    },
    {
      toolName: 'ebay_get_event_items',
      toolArguments: { eventIds: 'event-1' },
      expectedCall:
        'GET https://api.sandbox.ebay.com/buy/deal/v1/event_item?event_ids=event-1',
      expectedDocument: null,
      expectedTokenForm:
        'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope%2Fbuy.deal',
    },
    {
      toolName: 'ebay_get_access',
      toolArguments: {},
      expectedCall: 'GET https://api.sandbox.ebay.com/buy/feed/v1/access',
      expectedDocument: null,
      expectedTokenForm:
        'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope%2Fbuy.item.feed',
    },
    {
      toolName: 'ebay_get_feed_type',
      toolArguments: { feedTypeId: 'CURATED_ITEM_FEED' },
      expectedCall:
        'GET https://api.sandbox.ebay.com/buy/feed/v1/feed_type/CURATED_ITEM_FEED',
      expectedDocument: null,
      expectedTokenForm:
        'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope%2Fbuy.item.feed',
    },
    {
      toolName: 'ebay_get_feed_types',
      toolArguments: { feedScope: 'DAILY' },
      expectedCall:
        'GET https://api.sandbox.ebay.com/buy/feed/v1/feed_type?feed_scope=DAILY',
      expectedDocument: null,
      expectedTokenForm:
        'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope%2Fbuy.item.feed',
    },
    {
      toolName: 'ebay_get_file',
      toolArguments: { fileId: 'file-1' },
      expectedCall: 'GET https://api.sandbox.ebay.com/buy/feed/v1/file/file-1',
      expectedDocument: null,
      expectedTokenForm:
        'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope%2Fbuy.item.feed',
    },
    {
      toolName: 'ebay_get_files',
      toolArguments: { feedTypeId: 'CURATED_ITEM_FEED', lookBack: '60' },
      expectedCall:
        'GET https://api.sandbox.ebay.com/buy/feed/v1/file?feed_type_id=CURATED_ITEM_FEED&look_back=60',
      expectedDocument: null,
      expectedTokenForm:
        'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope%2Fbuy.item.feed',
    },
    {
      toolName: 'ebay_marketplace_insights_search',
      toolArguments: { q: 'drone', limit: 5 },
      expectedCall:
        'GET https://api.sandbox.ebay.com/buy/marketplace_insights/v1_beta/item_sales/search?limit=5&q=drone',
      expectedDocument: null,
      expectedTokenForm:
        'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope%2Fbuy.marketplace.insights',
    },
    {
      toolName: 'ebay_initiate_guest_checkout_session',
      toolArguments: {
        createGuestCheckoutSessionRequestV2: { lineItemInputs: [] },
      },
      expectedCall:
        'POST https://apix.sandbox.ebay.com/buy/order/v2/guest_checkout_session/initiate',
      expectedDocument: '{"lineItemInputs":[]}',
      expectedTokenForm:
        'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope%2Fbuy.guest.order',
    },
    {
      toolName: 'ebay_get_guest_checkout_session',
      toolArguments: { checkoutSessionId: 'session-1' },
      expectedCall:
        'GET https://apix.sandbox.ebay.com/buy/order/v2/guest_checkout_session/session-1',
      expectedDocument: null,
      expectedTokenForm:
        'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope%2Fbuy.guest.order',
    },
    {
      toolName: 'ebay_apply_guest_coupon',
      toolArguments: {
        checkoutSessionId: 'session-1',
        couponRequest: { redemptionCode: 'SAVE5' },
      },
      expectedCall:
        'POST https://apix.sandbox.ebay.com/buy/order/v2/guest_checkout_session/session-1/apply_coupon',
      expectedDocument: '{"redemptionCode":"SAVE5"}',
      expectedTokenForm:
        'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope%2Fbuy.guest.order',
    },
    {
      toolName: 'ebay_remove_guest_coupon',
      toolArguments: {
        checkoutSessionId: 'session-1',
        couponRequest: { redemptionCode: 'SAVE5' },
      },
      expectedCall:
        'POST https://apix.sandbox.ebay.com/buy/order/v2/guest_checkout_session/session-1/remove_coupon',
      expectedDocument: '{"redemptionCode":"SAVE5"}',
      expectedTokenForm:
        'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope%2Fbuy.guest.order',
    },
    {
      toolName: 'ebay_update_guest_quantity',
      toolArguments: {
        checkoutSessionId: 'session-1',
        updateQuantity: { lineItemId: 'line-1', quantity: 2 },
      },
      expectedCall:
        'POST https://apix.sandbox.ebay.com/buy/order/v2/guest_checkout_session/session-1/update_quantity',
      expectedDocument: '{"lineItemId":"line-1","quantity":2}',
      expectedTokenForm:
        'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope%2Fbuy.guest.order',
    },
    {
      toolName: 'ebay_update_guest_shipping_address',
      toolArguments: {
        checkoutSessionId: 'session-1',
        shippingAddress: { country: 'US' },
      },
      expectedCall:
        'POST https://apix.sandbox.ebay.com/buy/order/v2/guest_checkout_session/session-1/update_shipping_address',
      expectedDocument: '{"country":"US"}',
      expectedTokenForm:
        'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope%2Fbuy.guest.order',
    },
    {
      toolName: 'ebay_update_guest_shipping_option',
      toolArguments: {
        checkoutSessionId: 'session-1',
        updateShippingOption: {
          lineItemId: 'line-1',
          shippingOptionId: 'option-1',
        },
      },
      expectedCall:
        'POST https://apix.sandbox.ebay.com/buy/order/v2/guest_checkout_session/session-1/update_shipping_option',
      expectedDocument: '{"lineItemId":"line-1","shippingOptionId":"option-1"}',
      expectedTokenForm:
        'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope%2Fbuy.guest.order',
    },
    {
      toolName: 'ebay_get_guest_purchase_order',
      toolArguments: { purchaseOrderId: 'order-1' },
      expectedCall:
        'GET https://apix.sandbox.ebay.com/buy/order/v2/guest_purchase_order/order-1',
      expectedDocument: null,
      expectedTokenForm:
        'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope%2Fbuy.guest.order',
    },
    {
      toolName: 'ebay_get_bidding',
      toolArguments: { itemId: 'v1|110587051479|0' },
      expectedCall:
        'GET https://api.sandbox.ebay.com/buy/offer/v1_beta/bidding/v1%7C110587051479%7C0',
      expectedDocument: null,
      expectedTokenForm: 'grant_type=refresh_token&refresh_token=refresh-token',
    },
    {
      toolName: 'ebay_place_proxy_bid',
      toolArguments: {
        itemId: 'v1|110587051479|0',
        placeProxyBidRequest: {
          maxAmount: { currency: 'USD', value: '12.50' },
        },
      },
      expectedCall:
        'POST https://api.sandbox.ebay.com/buy/offer/v1_beta/bidding/v1%7C110587051479%7C0/place_proxy_bid',
      expectedDocument: '{"maxAmount":{"currency":"USD","value":"12.50"}}',
      expectedTokenForm: 'grant_type=refresh_token&refresh_token=refresh-token',
    },
  ];

  test.each(
    BUY_CALL_CASES,
  )('sends $toolName with the right token and scope', async function sendsBuyCallWithTokenAndScope({
    toolName,
    toolArguments,
    expectedCall,
    expectedDocument,
    expectedTokenForm,
  }) {
    const calls = stubEbayFetch({});
    const connection = await connectToEbayServer(EVERY_TOOL);

    const callReply = await connection.sendMcpRequest('tools/call', {
      name: toolName,
      arguments: toolArguments,
    });

    const [tokenCall, buyCall] = calls;
    expect(callReply).not.toMatchObject({ result: { isError: true } });
    expect(await tokenCall?.text()).toBe(expectedTokenForm);
    expect(`${buyCall?.method} ${buyCall?.url}`).toBe(expectedCall);

    const isDocumentSent = expectedDocument != null;

    if (isDocumentSent) {
      expect(await buyCall?.text()).toBe(expectedDocument);
    }
  });

  test('asks for its own scope when it looks for similar items', async function asksForSimilarItemsScope() {
    const calls = stubEbayFetch({});
    const connection = await connectToEbayServer();

    await connection.sendMcpRequest('tools/call', {
      name: 'ebay_get_similar_items',
      arguments: { itemId: '110123456789' },
    });

    const [tokenCall] = calls;
    expect(await tokenCall?.text()).toBe(
      'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope%2Fbuy.marketing.similaritems',
    );
  });

  test.each([
    'ebay_search',
    'ebay_get_item',
  ])('sends EBAY_BUYER_LOCATION with %s', async function sendsBuyerLocationWithTool(toolName) {
    const calls = stubEbayFetch({});
    const connection = await connectToEbayServer(EVERY_DEFAULT_TOOL, {
      ...credentials,
      buyerLocation: 'country=US,zip=19406',
    });

    await connection.sendMcpRequest('tools/call', {
      name: toolName,
      arguments: { q: 'drone', itemId: 'v1|1|0' },
    });

    const [, browseCall] = calls;
    expect(browseCall?.headers.get('X-EBAY-C-ENDUSERCTX')).toBe(
      'contextualLocation=country%3DUS%2Czip%3D19406',
    );
  });

  test('refuses an item id of .. before calling eBay', async function refusesDotDotItemId() {
    const calls = stubEbayFetch({});
    const connection = await connectToEbayServer();

    const callReply = await connection.sendMcpRequest('tools/call', {
      name: 'ebay_get_item',
      arguments: { itemId: '..' },
    });

    expect(callReply).toMatchObject({ result: { isError: true } });
    const isBrowseCallSent = calls.some(function isItemCall(request) {
      return request.url.includes('/buy/browse/');
    });
    expect(isBrowseCallSent).toBe(false);
  });

  test('rejects an item lookup without an item id before calling eBay', async function rejectsLookupWithoutItemId() {
    const calls = stubEbayFetch({});
    const connection = await connectToEbayServer();

    const callReply = await connection.sendMcpRequest('tools/call', {
      name: 'ebay_get_item',
      arguments: {},
    });

    expect(callReply).toMatchObject({ result: { isError: true } });
    expect(calls).toHaveLength(0);
  });
});
