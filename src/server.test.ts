import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { LATEST_PROTOCOL_VERSION } from '@modelcontextprotocol/server';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { BUYER_ACTIONS } from './testing/buyer-actions.js';
import { CHECKOUT_CALLS } from './testing/checkout-calls.js';
import {
  connectToEbayServer,
  credentials,
  EVERY_DEFAULT_TOOL,
  EVERY_TOOL,
  type McpConnection,
  stubEbayFetch,
} from './testing/mcp-connection.js';
import { SELLER_REST_CALLS } from './testing/seller-rest-calls.js';
import { listOperations, SELLER_ACTIONS } from './testing/seller-actions.js';
import { pickToolFamilies } from './tools/tool-families.js';

async function listToolNames(connection: McpConnection): Promise<string[]> {
  const listReply = await connection.sendMcpRequest('tools/list', {});
  const { tools } = (listReply as { result: { tools: { name: string }[] } })
    .result;

  return tools.map(function pickToolName(tool) {
    return tool.name;
  });
}

function stubTradingFetch(replyXml: string): Request[] {
  const calls: Request[] = [];

  function replyToFetch(
    requestUrl: RequestInfo | URL,
    fetchSettings?: RequestInit,
  ): Promise<Response> {
    const request = new Request(requestUrl, fetchSettings);
    calls.push(request);

    const isTokenCall = request.url.endsWith('/identity/v1/oauth2/token');

    if (isTokenCall) {
      return Promise.resolve(
        Response.json({ access_token: 'user-token', expires_in: 7200 }),
      );
    }

    return Promise.resolve(
      new Response(replyXml, { headers: { 'Content-Type': 'text/xml' } }),
    );
  }

  vi.stubGlobal('fetch', replyToFetch);
  return calls;
}

describe('eBay MCP server', function describeEbayMcpServer() {
  afterEach(function restoreStubsAfterServerTest() {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  test('reports the version of the installed package', async function reportsPackageVersion() {
    const connection = await connectToEbayServer();
    const packageJsonText = await readFile(
      path.join(import.meta.dirname, '..', 'package.json'),
      'utf8',
    );
    const { version } = JSON.parse(packageJsonText) as { version: string };

    const initializeReply = await connection.sendMcpRequest('initialize', {
      protocolVersion: LATEST_PROTOCOL_VERSION,
      capabilities: {},
      clientInfo: { name: 'test', version: '1.0.0' },
    });

    expect(initializeReply).toHaveProperty(
      'result.serverInfo.version',
      version,
    );
  });

  test('asks eBay for both the code and the message of a refused offer', async function asksForRefusedOfferCodeAndMessage() {
    const calls = stubEbayFetch({ data: { makeOffer: {} } });
    const connection = await connectToEbayServer(EVERY_TOOL);

    await connection.sendMcpRequest('tools/call', {
      name: 'ebay_make_offer',
      arguments: { itemId: '110', price: '40.00', currency: 'USD' },
    });

    const offerCall = calls.at(-1);
    const sentText = await offerCall?.text();

    expect(sentText).toContain(
      '... on BusinessError { errorCode errorMessage }',
    );
  });

  test('lists ping and the 457 default eBay tools once each', async function listsDefaultToolsOnce() {
    const connection = await connectToEbayServer();

    const listReply = await connection.sendMcpRequest('tools/list', {});

    const { tools } = (listReply as { result: { tools: { name: string }[] } })
      .result;
    const toolNames = tools.map(function pickToolName(tool) {
      return tool.name;
    });
    expect(toolNames).toHaveLength(458);
    expect(new Set(toolNames).size).toBe(458);
    expect(toolNames).toContain('ebay_catalog_search');
    expect(toolNames).toContain('ebay_get_item_feed');
    // Buying and bidding load only when EBAY_MCP_TOOLS names them.
    expect(toolNames).not.toContain('ebay_place_proxy_bid');
    expect(toolNames).not.toContain('ebay_initiate_guest_checkout_session');
    expect(toolNames).toContain('ebay_create_listing');
    expect(toolNames).toContain('ebay_ping');
    expect(toolNames).toContain('ebay_get_inventory_item');
    expect(toolNames).toContain('ebay_account_get_return_policies');
    expect(toolNames).toContain('ebay_metadata_get_return_policies');
    expect(toolNames).toContain('ebay_search');
    expect(toolNames).toContain('ebay_get_item');
    expect(toolNames).not.toContain('ebay_place_order');
    expect(toolNames).not.toContain('ebay_commit_to_purchase');
    expect(toolNames).not.toContain('ebay_make_offer');
    expect(toolNames).not.toContain('ebay_request_purchase_quote');
    // These return a private key or a client secret into the chat, so they also load only when named.
    expect(toolNames).not.toContain('ebay_create_signing_key');
    expect(toolNames).not.toContain('ebay_register_client');
  });

  test('describes every tool in its own words, so the AI can tell them apart', async function describesEveryToolInOwnWords() {
    const connection = await connectToEbayServer(EVERY_TOOL);

    const listReply = await connection.sendMcpRequest('tools/list', {});

    const { tools } = (
      listReply as {
        result: { tools: { name: string; description: string }[] };
      }
    ).result;
    const toolsWithSharedDescription = tools.filter(
      function isDescriptionShared(tool) {
        return tools.some(function hasSameDescription(otherTool) {
          return (
            otherTool.name != tool.name &&
            otherTool.description == tool.description
          );
        });
      },
    );
    const toolsWithoutRealDescription = tools.filter(
      function isDescriptionTooShort(tool) {
        return tool.description.split(' ').length < 4;
      },
    );

    expect(toolsWithSharedDescription).toEqual([]);
    expect(toolsWithoutRealDescription).toEqual([]);
  });

  test('tells the AI what to send in every field, not only the name of an eBay type', async function describesEveryToolField() {
    const connection = await connectToEbayServer(EVERY_TOOL);

    const listReply = await connection.sendMcpRequest('tools/list', {});

    const { tools } = (
      listReply as {
        result: {
          tools: {
            name: string;
            inputSchema: {
              properties?: Record<string, { description?: string }>;
            };
          }[];
        };
      }
    ).result;
    const fieldsWithOnlyTypeName: string[] = [];

    for (const tool of tools) {
      const toolFields = Object.entries(tool.inputSchema.properties ?? {});

      for (const [fieldName, { description = '' }] of toolFields) {
        const descriptionWords = description.split(' ');

        // Such as "eBay PaymentPolicyRequest.", which leaves the AI to guess the fields.
        if (descriptionWords[0] == 'eBay' && descriptionWords.length == 2) {
          fieldsWithOnlyTypeName.push(`${tool.name}: ${fieldName}`);
        }
      }
    }

    expect(fieldsWithOnlyTypeName).toEqual([]);
  });

  test('lists only the tools of the chosen families', async function listsChosenFamilyTools() {
    const connection = await connectToEbayServer({
      toolFamilies: pickToolFamilies(['sell-inventory']),
      isReadOnly: false,
    });

    const toolNames = await listToolNames(connection);

    expect(toolNames).toContain('ebay_ping');
    expect(toolNames).toContain('ebay_get_inventory_item');
    expect(toolNames).not.toContain('ebay_get_payment_dispute');
  });

  test('rejects an unknown tool family', function rejectsUnknownFamily() {
    function pickUnknownFamily(): void {
      pickToolFamilies(['sell-shipping']);
    }

    expect(pickUnknownFamily).toThrow(
      'Unknown EBAY_MCP_TOOLS family "sell-shipping"',
    );
  });

  test('lists only read tools in read-only mode', async function listsOnlyReadTools() {
    const connection = await connectToEbayServer({
      toolFamilies: pickToolFamilies(null),
      isReadOnly: true,
    });

    const listReply = await connection.sendMcpRequest('tools/list', {});

    const { tools } = (
      listReply as {
        result: {
          tools: { name: string; annotations?: { readOnlyHint?: boolean } }[];
        };
      }
    ).result;
    const filteringChangeTools = tools.filter(function isChangeTool(tool) {
      return tool.annotations?.readOnlyHint != true;
    });
    const toolNames = await listToolNames(connection);
    expect(filteringChangeTools).toEqual([]);
    expect(toolNames).toContain('ebay_get_inventory_item');
    expect(toolNames).toContain('ebay_find_listing_recommendations');
    expect(toolNames).toContain('ebay_search_by_image');
    expect(toolNames).toContain('ebay_check_compatibility');
    expect(toolNames).not.toContain('ebay_delete_inventory_item');
  });

  test('marks reads as read-only and deletes as destructive', async function marksReadsAndDeletes() {
    const connection = await connectToEbayServer();

    const listReply = await connection.sendMcpRequest('tools/list', {});

    const { tools } = (
      listReply as {
        result: { tools: { name: string; annotations?: unknown }[] };
      }
    ).result;
    const readTool = tools.find(function isGetInventoryItem(tool) {
      return tool.name == 'ebay_get_inventory_item';
    });
    const deleteTool = tools.find(function isDeleteInventoryItem(tool) {
      return tool.name == 'ebay_delete_inventory_item';
    });
    expect(readTool?.annotations).toEqual({ readOnlyHint: true });
    expect(deleteTool?.annotations).toEqual({
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: true,
    });
  });

  test('gets an inventory item with the SKU encoded in the path', async function getsInventoryItemByEncodedSku() {
    const calls = stubEbayFetch({ sku: 'ABC 123/4' });
    const connection = await connectToEbayServer();

    const callReply = await connection.sendMcpRequest('tools/call', {
      name: 'ebay_get_inventory_item',
      arguments: { sku: 'ABC 123/4' },
    });

    const [, itemCall] = calls;
    expect(itemCall?.method).toBe('GET');
    expect(itemCall?.url).toBe(
      'https://api.sandbox.ebay.com/sell/inventory/v1/inventory_item/ABC%20123%2F4',
    );
    expect(itemCall?.headers.get('Authorization')).toBe('Bearer user-token');
    expect(callReply).toMatchObject({
      result: {
        content: [{ type: 'text', text: '{\n  "sku": "ABC 123/4"\n}' }],
      },
    });
  });

  test('puts the inventory item as a JSON document', async function putsInventoryItemAsJson() {
    const calls = stubEbayFetch(null);
    const connection = await connectToEbayServer();
    const inventoryItem = { condition: 'NEW' };

    await connection.sendMcpRequest('tools/call', {
      name: 'ebay_create_or_replace_inventory_item',
      arguments: { sku: 'shoe-1', inventoryItem },
    });

    const [, saveCall] = calls;
    expect(saveCall?.method).toBe('PUT');
    expect(saveCall?.url).toBe(
      'https://api.sandbox.ebay.com/sell/inventory/v1/inventory_item/shoe-1',
    );
    expect(saveCall?.headers.get('Content-Type')).toBe('application/json');
    expect(await saveCall?.text()).toBe('{"condition":"NEW"}');
  });

  test('sends only the offer filters that were given', async function sendsOnlyGivenOfferFilters() {
    const calls = stubEbayFetch({ offers: [] });
    const connection = await connectToEbayServer();

    await connection.sendMcpRequest('tools/call', {
      name: 'ebay_get_offers',
      arguments: { sku: 'shoe-1', marketplaceId: 'EBAY_US', limit: '10' },
    });

    const [, offerCall] = calls;
    expect(offerCall?.url).toBe(
      'https://api.sandbox.ebay.com/sell/inventory/v1/offer?limit=10&marketplace_id=EBAY_US&sku=shoe-1',
    );
  });

  test('creates an auction with the AddItem call as Trading XML', async function createsAuctionWithAddItem() {
    const calls = stubTradingFetch(
      '<AddItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack><ItemID>110</ItemID></AddItemResponse>',
    );
    const connection = await connectToEbayServer();

    const callReply = await connection.sendMcpRequest('tools/call', {
      name: 'ebay_create_listing',
      arguments: {
        format: 'AUCTION',
        listing: { Title: 'Old mug', ListingDuration: 'Days_7' },
      },
    });

    const [, tradingCall] = calls;
    expect(tradingCall?.url).toBe('https://api.sandbox.ebay.com/ws/api.dll');
    expect(tradingCall?.headers.get('X-EBAY-API-CALL-NAME')).toBe('AddItem');
    expect(tradingCall?.headers.get('X-EBAY-API-SITEID')).toBe('0');
    expect(tradingCall?.headers.get('X-EBAY-API-IAF-TOKEN')).toBe('user-token');
    expect(await tradingCall?.text()).toContain(
      '<Item><Title>Old mug</Title><ListingDuration>Days_7</ListingDuration><ListingType>Chinese</ListingType></Item>',
    );
    expect(callReply).toMatchObject({
      result: { content: [{ type: 'text' }] },
    });
    expect(JSON.stringify(callReply)).toContain('\\"ItemID\\": \\"110\\"');
  });

  test('ends a fixed price listing with EndFixedPriceItem and the default reason', async function endsFixedPriceListing() {
    const calls = stubTradingFetch(
      '<EndFixedPriceItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack></EndFixedPriceItemResponse>',
    );
    const connection = await connectToEbayServer();

    await connection.sendMcpRequest('tools/call', {
      name: 'ebay_end_listing',
      arguments: { itemId: '110' },
    });

    const [, tradingCall] = calls;
    expect(tradingCall?.headers.get('X-EBAY-API-CALL-NAME')).toBe(
      'EndFixedPriceItem',
    );
    expect(await tradingCall?.text()).toContain(
      '<ItemID>110</ItemID><EndingReason>NotAvailable</EndingReason>',
    );
  });

  const MUG = { Title: 'Old mug' };
  const MUG_ITEM = '<Item><Title>Old mug</Title></Item>';
  const AUCTION_MUG_ITEM =
    '<Item><Title>Old mug</Title><ListingType>Chinese</ListingType></Item>';
  const CHANGED_MUG_ITEM =
    '<Item><Title>Old mug</Title><ItemID>110</ItemID></Item>';
  const ENDED_ITEM =
    '<ItemID>110</ItemID><EndingReason>NotAvailable</EndingReason>';

  test.each([
    {
      toolName: 'ebay_verify_listing',
      toolArguments: { listing: MUG },
      callName: 'VerifyAddFixedPriceItem',
      sentXml: MUG_ITEM,
    },
    {
      toolName: 'ebay_verify_listing',
      toolArguments: { format: 'AUCTION', listing: MUG },
      callName: 'VerifyAddItem',
      sentXml: AUCTION_MUG_ITEM,
    },
    {
      toolName: 'ebay_create_listing',
      toolArguments: { listing: MUG },
      callName: 'AddFixedPriceItem',
      sentXml: MUG_ITEM,
    },
    {
      toolName: 'ebay_create_listing',
      toolArguments: { format: 'FIXED_PRICE', listing: MUG },
      callName: 'AddFixedPriceItem',
      sentXml: MUG_ITEM,
    },
    {
      toolName: 'ebay_create_listing',
      toolArguments: { format: 'AUCTION', listing: MUG },
      callName: 'AddItem',
      sentXml: AUCTION_MUG_ITEM,
    },
    {
      toolName: 'ebay_revise_listing',
      toolArguments: { itemId: '110', listing: MUG },
      callName: 'ReviseFixedPriceItem',
      sentXml: CHANGED_MUG_ITEM,
    },
    {
      toolName: 'ebay_revise_listing',
      toolArguments: { format: 'AUCTION', itemId: '110', listing: MUG },
      callName: 'ReviseItem',
      sentXml: CHANGED_MUG_ITEM,
    },
    {
      toolName: 'ebay_end_listing',
      toolArguments: { itemId: '110' },
      callName: 'EndFixedPriceItem',
      sentXml: ENDED_ITEM,
    },
    {
      toolName: 'ebay_end_listing',
      toolArguments: { format: 'AUCTION', itemId: '110' },
      callName: 'EndItem',
      sentXml: ENDED_ITEM,
    },
    {
      toolName: 'ebay_relist_item',
      toolArguments: { itemId: '110', listing: MUG },
      callName: 'RelistFixedPriceItem',
      sentXml: CHANGED_MUG_ITEM,
    },
    {
      toolName: 'ebay_relist_item',
      toolArguments: { format: 'AUCTION', itemId: '110', listing: MUG },
      callName: 'RelistItem',
      sentXml: CHANGED_MUG_ITEM,
    },
  ])('$toolName calls $callName for the chosen listing format', async function sendsChosenFormat({
    toolName,
    toolArguments,
    callName,
    sentXml,
  }) {
    const calls = stubTradingFetch(
      `<${callName}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack></${callName}Response>`,
    );
    const connection = await connectToEbayServer();

    await connection.sendMcpRequest('tools/call', {
      name: toolName,
      arguments: toolArguments,
    });

    const [, tradingCall] = calls;
    expect(tradingCall?.headers.get('X-EBAY-API-CALL-NAME')).toBe(callName);
    expect(await tradingCall?.text()).toContain(sentXml);
  });

  test.each([
    { toolName: 'ebay_verify_listing', callName: 'VerifyAddItem' },
    { toolName: 'ebay_create_listing', callName: 'AddItem' },
  ])('$toolName keeps an auction an auction when the listing names another type', async function keepsAuction({
    toolName,
    callName,
  }) {
    const calls = stubTradingFetch(
      `<${callName}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack></${callName}Response>`,
    );
    const connection = await connectToEbayServer();

    await connection.sendMcpRequest('tools/call', {
      name: toolName,
      arguments: {
        format: 'AUCTION',
        listing: { ListingType: 'FixedPriceItem' },
      },
    });

    const [, tradingCall] = calls;
    expect(await tradingCall?.text()).toContain(
      '<Item><ListingType>Chinese</ListingType></Item>',
    );
  });

  test.each([
    {
      toolName: 'ebay_revise_listing',
      format: 'FIXED_PRICE',
      callName: 'ReviseFixedPriceItem',
    },
    {
      toolName: 'ebay_revise_listing',
      format: 'AUCTION',
      callName: 'ReviseItem',
    },
    {
      toolName: 'ebay_relist_item',
      format: 'FIXED_PRICE',
      callName: 'RelistFixedPriceItem',
    },
    {
      toolName: 'ebay_relist_item',
      format: 'AUCTION',
      callName: 'RelistItem',
    },
  ])('$toolName changes the chosen $format item, not one named inside the listing', async function changesChosenItem({
    toolName,
    format,
    callName,
  }) {
    const calls = stubTradingFetch(
      `<${callName}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack></${callName}Response>`,
    );
    const connection = await connectToEbayServer();

    await connection.sendMcpRequest('tools/call', {
      name: toolName,
      arguments: { format, itemId: '110', listing: { ItemID: '999' } },
    });

    const [, tradingCall] = calls;
    expect(await tradingCall?.text()).toContain(
      '<Item><ItemID>110</ItemID></Item>',
    );
  });

  test('sends the counter offer price with its currency', async function sendsCounterOfferCurrency() {
    const calls = stubTradingFetch(
      '<RespondToBestOfferResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack></RespondToBestOfferResponse>',
    );
    const connection = await connectToEbayServer();

    await connection.sendMcpRequest('tools/call', {
      name: 'ebay_respond_to_best_offer',
      arguments: {
        itemId: '110',
        bestOfferIds: ['330'],
        decision: 'Counter',
        counterOfferPrice: { amount: '17.50', currency: 'USD' },
      },
    });

    const [, tradingCall] = calls;
    expect(await tradingCall?.text()).toContain(
      '<CounterOfferPrice currencyID="USD">17.50</CounterOfferPrice>',
    );
  });

  test('sends no counter offer price when none is given', async function omitsMissingCounterOfferPrice() {
    const calls = stubTradingFetch(
      '<RespondToBestOfferResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack></RespondToBestOfferResponse>',
    );
    const connection = await connectToEbayServer();

    await connection.sendMcpRequest('tools/call', {
      name: 'ebay_respond_to_best_offer',
      arguments: { itemId: '110', bestOfferIds: ['330'], decision: 'Decline' },
    });

    const [, tradingCall] = calls;
    const requestXml = await tradingCall?.text();
    expect(requestXml).toContain('<Action>Decline</Action>');
    expect(requestXml).not.toContain('CounterOfferPrice');
  });

  test('returns eBay Trading errors as a tool error', async function returnsTradingErrorsAsToolError() {
    stubTradingFetch(
      '<GetItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Failure</Ack><Errors><LongMessage>Item not found.</LongMessage><ErrorCode>17</ErrorCode></Errors></GetItemResponse>',
    );
    const connection = await connectToEbayServer();

    const callReply = await connection.sendMcpRequest('tools/call', {
      name: 'ebay_get_listing',
      arguments: { itemId: '999' },
    });

    expect(callReply).toMatchObject({ result: { isError: true } });
    expect(JSON.stringify(callReply)).toContain('Item not found. (code 17)');
  });

  test('rejects a call without the required SKU', async function rejectsCallWithoutSku() {
    const calls = stubEbayFetch({});
    const connection = await connectToEbayServer();

    const callReply = await connection.sendMcpRequest('tools/call', {
      name: 'ebay_get_inventory_item',
      arguments: {},
    });

    expect(callReply).toMatchObject({ result: { isError: true } });
    expect(calls).toHaveLength(0);
  });

  test('sends snake case query names for camel case arguments', async function sendsSnakeCaseQueryNames() {
    const calls = stubEbayFetch({ tasks: [] });
    const connection = await connectToEbayServer();

    await connection.sendMcpRequest('tools/call', {
      name: 'ebay_get_order_tasks',
      arguments: { feedType: 'LMS_ORDER_REPORT', lookBackDays: '7' },
    });

    const [, taskCall] = calls;
    expect(taskCall?.url).toBe(
      'https://api.sandbox.ebay.com/sell/feed/v1/order_task?feed_type=LMS_ORDER_REPORT&look_back_days=7',
    );
  });

  test('runs a GraphQL read with its variables and returns the data and errors', async function runsGraphqlRead() {
    const calls = stubEbayFetch({
      data: { orders: null },
      errors: [{ message: 'Insufficient permissions' }],
    });
    const connection = await connectToEbayServer();
    const graphqlRead = {
      query: 'query Orders($input: OrdersInput) { orders(input: $input) }',
      variables: { input: { pageSize: 5 } },
    };

    const reply = await connection.sendMcpRequest('tools/call', {
      name: 'ebay_run_graphql_query',
      arguments: graphqlRead,
    });

    const [, graphqlCall] = calls;
    expect(graphqlCall?.url).toBe(
      'https://graphqlapi.sandbox.ebay.com/graphql',
    );
    expect(await graphqlCall?.json()).toEqual(graphqlRead);

    const replyText = JSON.stringify(reply);
    expect(replyText).toContain('orders');
    expect(replyText).toContain('Insufficient permissions');
  });

  test('searches the GraphQL schema with the seller question', async function searchesGraphqlSchema() {
    const calls = stubEbayFetch({ results: [] });
    const connection = await connectToEbayServer();

    await connection.sendMcpRequest('tools/call', {
      name: 'ebay_search_graphql_schema',
      arguments: { prompt: 'open returns', operationType: 'Query' },
    });

    const [tokenCall, searchCall] = calls;
    const tokenFields = new URLSearchParams(await tokenCall?.text());
    expect(tokenFields.get('grant_type')).toBe('client_credentials');

    const searchUrl = new URL(searchCall?.url ?? '');
    expect(searchUrl.pathname).toBe('/developer/mcp/v1/gqlmcp/search');
    expect(Object.fromEntries(searchUrl.searchParams)).toEqual({
      prompt: 'open returns',
      operationType: 'Query',
    });
  });

  test('refuses text that is not GraphQL before calling eBay', async function refusesNonGraphqlText() {
    const calls = stubEbayFetch({});
    const connection = await connectToEbayServer();

    const reply = await connection.sendMcpRequest('tools/call', {
      name: 'ebay_run_graphql_query',
      arguments: { query: 'show me my returns' },
    });

    expect(reply).toMatchObject({ result: { isError: true } });
    expect(calls).toEqual([]);
  });

  test.each([
    ['a change', 'mutation { endListing(input: {}) { __typename } }'],
    [
      'a change behind a comment that says query',
      '# query\nmutation { endListing(input: {}) { __typename } }',
    ],
    [
      'a change after a read',
      'query Read { user { __typename } } mutation End { endListing(input: {}) { __typename } }',
    ],
    ['a subscription', 'subscription { listingEnded { __typename } }'],
  ])('refuses %s in the GraphQL read tool before calling eBay', async function refusesGraphqlWriteInReadTool(_caseName, query) {
    const calls = stubEbayFetch({});
    const connection = await connectToEbayServer();

    const reply = await connection.sendMcpRequest('tools/call', {
      name: 'ebay_run_graphql_query',
      arguments: { query },
    });

    expect(JSON.stringify(reply)).toContain('This tool only reads');
    expect(calls).toEqual([]);
  });

  test.each([
    ...SELLER_ACTIONS,
    ...BUYER_ACTIONS,
  ])('$toolName sends eBay exactly what the user asked for', async function sendsExactSellerOrBuyerAction({
    toolName,
    toolArguments,
    operationName,
    sentInput,
  }) {
    const calls = stubEbayFetch({
      data: { [operationName]: { __typename: 'Accepted' } },
    });
    const connection = await connectToEbayServer(EVERY_TOOL);

    const reply = await connection.sendMcpRequest('tools/call', {
      name: toolName,
      arguments: toolArguments,
    });

    const [, actionCall] = calls;
    const { query, variables } = (await actionCall?.json()) as {
      query: string;
      variables: { input: unknown };
    };
    expect(variables.input).toEqual(sentInput);
    expect(listOperations(query)).toEqual([`mutation ${operationName}`]);
    expect(JSON.stringify(reply)).toContain('Accepted');
  });

  test('hides every seller and buyer action in read-only mode', async function hidesActionsInReadOnlyMode() {
    const connection = await connectToEbayServer({
      ...EVERY_TOOL,
      isReadOnly: true,
    });

    const toolNames = await listToolNames(connection);

    for (const { toolName } of [...SELLER_ACTIONS, ...BUYER_ACTIONS]) {
      expect(toolNames).not.toContain(toolName);
    }

    expect(toolNames).toContain('ebay_run_graphql_query');
  });

  test.each([
    ['ebay_update_listing', 'updateListing'],
    ['ebay_relist_listing', 'relistListing'],
  ])('%s only checks when asked to, even when the changes say to do it', async function onlyChecksWhenAskedTo(toolName, operationName) {
    const calls = stubEbayFetch({
      data: { [operationName]: { __typename: 'ValidationSuccess' } },
    });
    const connection = await connectToEbayServer();

    await connection.sendMcpRequest('tools/call', {
      name: toolName,
      arguments: {
        listingId: '110',
        marketplace: 'EBAY_US',
        changes: { options: { operationMode: 'EXECUTE' } },
        operationMode: 'VALIDATE',
      },
    });

    const [, listingCall] = calls;
    expect(await listingCall?.json()).toMatchObject({
      variables: { input: { options: { operationMode: 'VALIDATE' } } },
    });
  });

  test.each([
    {
      refusal: 'to keep the whole item price in a refund',
      toolName: 'ebay_process_return_refund',
      toolArguments: {
        returnId: '50',
        returnLineItemRefundWithholdings: [
          {
            returnLineItemId: '51',
            withholdPercentageOnItemPrice: 100,
            withholdReturnRefundReason: ['RETURNED_IN_USED_CONDITION'],
            withholdShippingCostFromRefund: false,
          },
        ],
      },
    },
    {
      refusal: 'to offer the whole item price as a partial refund',
      toolName: 'ebay_propose_keep_item_with_partial_refund',
      toolArguments: {
        returnId: '50',
        keepItemPartialRefundTerms: [
          {
            returnLineItemId: '51',
            itemPriceRefundPercentage: 100,
            itemShippingPriceWaived: false,
          },
        ],
      },
    },
    {
      refusal: 'a combined invoice for one sale',
      toolName: 'ebay_create_purchase_quote',
      toolArguments: {
        lineItems: [{ itemCommitmentId: '05-1' }],
        logisticsOptions: {},
      },
    },
    {
      refusal: 'to cut a combined invoice down to one sale',
      toolName: 'ebay_bulk_update_purchase_quotes',
      toolArguments: {
        updates: [
          {
            purchaseQuoteId: '18-1',
            lineItems: [{ itemCommitmentId: '05-1' }],
          },
        ],
      },
    },
    {
      refusal: 'to mark more than 100 orders as paid at once',
      toolName: 'ebay_mark_orders_paid',
      toolArguments: { orderIds: new Array(101).fill('12-1') },
    },
    {
      refusal: 'a private note over 255 characters',
      toolName: 'ebay_create_or_replace_user_note',
      toolArguments: { itemId: '110', userNote: 'x'.repeat(256) },
    },
  ])('refuses $refusal before calling eBay', async function refusesActionBeforeCallingEbay({
    toolName,
    toolArguments,
  }) {
    const calls = stubEbayFetch({});
    const connection = await connectToEbayServer();

    const reply = await connection.sendMcpRequest('tools/call', {
      name: toolName,
      arguments: toolArguments,
    });

    expect(reply).toMatchObject({ result: { isError: true } });
    expect(calls).toEqual([]);
  });

  test('reads the leads of one classified ad with the leads permission', async function readsClassifiedAdLeads() {
    const calls = stubEbayFetch({ classifiedLeads: [] });
    const connection = await connectToEbayServer();

    await connection.sendMcpRequest('tools/call', {
      name: 'ebay_get_classified_leads_by_item_id',
      arguments: { itemId: '110', status: 'Unanswered' },
    });

    const [tokenCall, leadsCall] = calls;
    const tokenFields = new URLSearchParams(await tokenCall?.text());
    expect(tokenFields.get('scope')).toBe(
      'https://api.ebay.com/oauth/api_scope/sell.leads',
    );
    expect(leadsCall?.url).toBe(
      'https://api.sandbox.ebay.com/sell/leads/v1/classified_lead/110?status=Unanswered',
    );
  });

  test('tells the seller which price changes eBay refused and why', async function explainsRefusedPriceChanges() {
    stubEbayFetch({
      data: {
        bulkUpdateInventory: {
          __typename: 'BulkUpdateInventoryPartialFailure',
          failures: [{ errorMessage: 'This listing has ended' }],
        },
      },
    });
    const connection = await connectToEbayServer();

    const reply = await connection.sendMcpRequest('tools/call', {
      name: 'ebay_bulk_update_inventory',
      arguments: { inventoryUpdates: [{ listingId: '1', fixedPrice: '9.99' }] },
    });

    expect(JSON.stringify(reply)).toContain('This listing has ended');
  });

  test('refuses a price change for more than 4 items before calling eBay', async function refusesPriceChangeOverFourItems() {
    const calls = stubEbayFetch({});
    const connection = await connectToEbayServer();
    const fiveUpdates = ['1', '2', '3', '4', '5'].map(
      function createUpdate(listingId) {
        return { listingId, fixedPrice: '9.99' };
      },
    );

    const reply = await connection.sendMcpRequest('tools/call', {
      name: 'ebay_bulk_update_inventory',
      arguments: { inventoryUpdates: fiveUpdates },
    });

    expect(reply).toMatchObject({ result: { isError: true } });
    expect(calls).toEqual([]);
  });

  test('calls the apiz host for payment disputes', async function callsApizForDisputes() {
    const calls = stubEbayFetch({});
    const connection = await connectToEbayServer();

    await connection.sendMcpRequest('tools/call', {
      name: 'ebay_get_payment_dispute',
      arguments: { paymentDisputeId: 'dispute-1' },
    });

    const [, disputeCall] = calls;
    expect(disputeCall?.url).toBe(
      'https://apiz.sandbox.ebay.com/sell/fulfillment/v1/payment_dispute/dispute-1',
    );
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
        limit: '20',
        offset: '40',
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
        limit: '5',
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
      toolArguments: { q: 'drone', limit: '5' },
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
      toolArguments: { categoryIds: '9355', limit: '10' },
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
      toolArguments: { limit: '5' },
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
      toolArguments: { q: 'drone', limit: '5' },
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

  test('lists the buying and secret key tools only when EBAY_MCP_TOOLS names them', async function listsOptInBuyingTools() {
    const connection = await connectToEbayServer(EVERY_TOOL);

    const toolNames = await listToolNames(connection);

    expect(toolNames).toHaveLength(575);
    expect(new Set(toolNames).size).toBe(575);
    expect(toolNames).toContain('ebay_place_proxy_bid');
    expect(toolNames).toContain('ebay_initiate_guest_checkout_session');
    expect(toolNames).toContain('ebay_place_order');
    expect(toolNames).toContain('ebay_create_signing_key');
    expect(toolNames).toContain('ebay_register_client');
  });

  test.each([
    ...CHECKOUT_CALLS,
    ...SELLER_REST_CALLS,
  ])('sends $toolName as eBay describes it', async function sendsCallAsEbayDescribes({
    toolName,
    toolArguments,
    sentCall,
    sentDocument,
  }) {
    const calls = stubEbayFetch({});
    const connection = await connectToEbayServer(EVERY_TOOL);

    const callReply = await connection.sendMcpRequest('tools/call', {
      name: toolName,
      arguments: toolArguments,
    });

    const [, ebayCall] = calls;
    expect(callReply).not.toMatchObject({ result: { isError: true } });
    expect(`${ebayCall?.method} ${ebayCall?.url}`).toBe(sentCall);

    const sentText = await ebayCall?.text();

    if (sentDocument == null) {
      expect(sentText).toBe('');
    } else {
      expect(JSON.parse(sentText ?? '')).toEqual(sentDocument);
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

  test('hides bidding and checkout changes in read-only mode even when named', async function hidesBiddingInReadOnlyMode() {
    const connection = await connectToEbayServer({
      ...EVERY_TOOL,
      isReadOnly: true,
    });

    const toolNames = await listToolNames(connection);

    expect(toolNames).toContain('ebay_get_bidding');
    expect(toolNames).toContain('ebay_get_guest_checkout_session');
    expect(toolNames).not.toContain('ebay_place_proxy_bid');
    expect(toolNames).not.toContain('ebay_initiate_guest_checkout_session');
    expect(toolNames).not.toContain('ebay_update_guest_quantity');
    expect(toolNames).not.toContain('ebay_initiate_checkout_session');
    expect(toolNames).not.toContain('ebay_place_order');
    expect(toolNames).not.toContain('ebay_create_signing_key');
    expect(toolNames).not.toContain('ebay_register_client');
  });

  test.each([
    'ebay_place_proxy_bid',
    'ebay_place_order',
    'ebay_activate_promotion',
    'ebay_report_vero_violations',
    'ebay_commit_to_purchase',
    'ebay_make_offer',
    'ebay_append_seller_return_response_rule',
    'ebay_delete_seller_return_rule',
    'ebay_remove_all_from_watch_list',
    'ebay_place_offer',
    'ebay_issue_return_refund',
    'ebay_issue_inquiry_refund',
    'ebay_approve_cancellation',
    'ebay_add_items',
    'ebay_revoke_token',
  ])('marks %s as destructive, so a client can ask first', async function marksToolAsDestructive(toolName) {
    const connection = await connectToEbayServer(EVERY_TOOL);

    const listReply = await connection.sendMcpRequest('tools/list', {});

    const { tools } = (
      listReply as {
        result: { tools: { name: string; annotations?: unknown }[] };
      }
    ).result;
    const bindingTool = tools.find(function isBindingTool(tool) {
      return tool.name == toolName;
    });
    expect(bindingTool?.annotations).toEqual({
      readOnlyHint: false,
      destructiveHint: true,
    });
  });

  test('downloads one item feed chunk with the Range and Accept headers', async function downloadsFeedChunkWithRangeHeaders() {
    const downloadFolder = await mkdtemp(path.join(tmpdir(), 'ebay-feed-'));
    vi.stubEnv('EBAY_DOWNLOAD_FOLDER', downloadFolder);
    const calls = stubEbayFetch('feed rows');
    const connection = await connectToEbayServer();

    const callReply = await connection.sendMcpRequest('tools/call', {
      name: 'ebay_get_item_feed',
      arguments: {
        feedScope: 'NEWLY_LISTED',
        categoryId: '267',
        range: 'bytes=0-10485759',
      },
    });

    const [, feedCall] = calls;
    expect(feedCall?.url).toBe(
      'https://api.sandbox.ebay.com/buy/feed/v1_beta/item?feed_scope=NEWLY_LISTED&category_id=267',
    );
    expect(feedCall?.headers.get('Range')).toBe('bytes=0-10485759');
    expect(feedCall?.headers.get('Accept')).toBe(
      'application/json,text/tab-separated-values',
    );
    expect(JSON.stringify(callReply)).toContain('item-feed-267.tsv.gz');
    await rm(downloadFolder, { recursive: true, force: true });
  });

  test('refuses a feed range over 100 MB before calling eBay', async function refusesOversizedFeedRange() {
    const calls = stubEbayFetch({});
    const connection = await connectToEbayServer();

    const callReply = await connection.sendMcpRequest('tools/call', {
      name: 'ebay_get_item_feed',
      arguments: {
        feedScope: 'NEWLY_LISTED',
        categoryId: '267',
        range: 'bytes=0-104857600',
      },
    });

    expect(callReply).toMatchObject({ result: { isError: true } });
    expect(calls).toHaveLength(0);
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

  test('asks for an application token for public taxonomy calls', async function asksApplicationTokenForTaxonomy() {
    const calls = stubEbayFetch({ categoryTreeId: '0' });
    const connection = await connectToEbayServer();

    await connection.sendMcpRequest('tools/call', {
      name: 'ebay_get_default_category_tree_id',
      arguments: { marketplaceId: 'EBAY_US' },
    });

    const [tokenCall, treeCall] = calls;
    expect(await tokenCall?.text()).toContain('grant_type=client_credentials');
    expect(treeCall?.url).toBe(
      'https://api.sandbox.ebay.com/commerce/taxonomy/v1/get_default_category_tree_id?marketplace_id=EBAY_US',
    );
  });
});
