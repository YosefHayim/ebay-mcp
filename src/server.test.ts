import {
  InMemoryTransport,
  LATEST_PROTOCOL_VERSION,
  type JSONRPCMessage,
} from '@modelcontextprotocol/server';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { EbayClient } from './ebay/ebay-client.js';
import type { EbayCredentials } from './environment.js';
import { createEbayMcpServer, type ToolSelection } from './server.js';
import { pickToolFamilies } from './tools/tool-families.js';

const credentials: EbayCredentials = {
  clientId: 'client-id',
  clientSecret: 'client-secret',
  site: 'sandbox',
  refreshToken: 'refresh-token',
  marketplaceId: 'EBAY_US',
  contentLanguage: 'en-US',
};

const EVERY_TOOL: ToolSelection = {
  toolFamilies: pickToolFamilies(null),
  isReadOnly: false,
};

interface McpConnection {
  sendMcpRequest: (
    method: string,
    fields: Record<string, unknown>,
  ) => Promise<unknown>;
}

async function connectToEbayServer(
  toolSelection: ToolSelection = EVERY_TOOL,
): Promise<McpConnection> {
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  const pendingReplies = new Map<
    string | number,
    (reply: JSONRPCMessage) => void
  >();
  let nextRequestId = 1;

  clientSide.onmessage = function deliverReply(reply) {
    const isRequestReply = 'id' in reply;

    if (!isRequestReply) {
      return;
    }

    const replyId = reply.id;
    const hasReplyId = replyId != null;

    if (hasReplyId) {
      pendingReplies.get(replyId)?.(reply);
    }
  };

  const server = createEbayMcpServer(
    new EbayClient(credentials),
    toolSelection,
  );
  await server.connect(serverSide);
  await clientSide.start();

  async function sendMcpRequest(
    method: string,
    fields: Record<string, unknown>,
  ) {
    const requestId = nextRequestId;
    nextRequestId += 1;

    const replyArrived = new Promise<JSONRPCMessage>(
      function waitForReply(resolveReply) {
        pendingReplies.set(requestId, resolveReply);
      },
    );

    await clientSide.send({
      jsonrpc: '2.0',
      id: requestId,
      method,
      params: fields,
    });
    return replyArrived;
  }

  await sendMcpRequest('initialize', {
    protocolVersion: LATEST_PROTOCOL_VERSION,
    capabilities: {},
    clientInfo: { name: 'test', version: '1.0.0' },
  });
  await clientSide.send({
    jsonrpc: '2.0',
    method: 'notifications/initialized',
  });

  return { sendMcpRequest };
}

async function listToolNames(connection: McpConnection): Promise<string[]> {
  const listReply = await connection.sendMcpRequest('tools/list', {});
  const { tools } = (listReply as { result: { tools: { name: string }[] } })
    .result;

  return tools.map(function pickToolName(tool) {
    return tool.name;
  });
}

function stubEbayFetch(ebayDocument: unknown): Request[] {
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

    return Promise.resolve(Response.json(ebayDocument));
  }

  vi.stubGlobal('fetch', replyToFetch);
  return calls;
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

describe('eBay MCP server', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test('lists ping and the 374 eBay tools once each', async () => {
    const connection = await connectToEbayServer();

    const listReply = await connection.sendMcpRequest('tools/list', {});

    const { tools } = (listReply as { result: { tools: { name: string }[] } })
      .result;
    const toolNames = tools.map(function pickToolName(tool) {
      return tool.name;
    });
    expect(toolNames).toHaveLength(375);
    expect(new Set(toolNames).size).toBe(375);
    expect(toolNames).toContain('ebay_create_listing');
    expect(toolNames).toContain('ebay_ping');
    expect(toolNames).toContain('ebay_get_inventory_item');
    expect(toolNames).toContain('ebay_account_get_return_policies');
    expect(toolNames).toContain('ebay_metadata_get_return_policies');
    expect(toolNames).toContain('ebay_search');
    expect(toolNames).toContain('ebay_get_item');
    // These returned a private key or a client secret into the chat.
    expect(toolNames).not.toContain('ebay_create_signing_key');
    expect(toolNames).not.toContain('ebay_register_client');
  });

  test('lists only the tools of the chosen families', async () => {
    const connection = await connectToEbayServer({
      toolFamilies: pickToolFamilies(['sell-inventory']),
      isReadOnly: false,
    });

    const toolNames = await listToolNames(connection);

    expect(toolNames).toContain('ebay_ping');
    expect(toolNames).toContain('ebay_get_inventory_item');
    expect(toolNames).not.toContain('ebay_get_payment_dispute');
  });

  test('rejects an unknown tool family', () => {
    function pickUnknownFamily(): void {
      pickToolFamilies(['sell-shipping']);
    }

    expect(pickUnknownFamily).toThrow(
      'Unknown EBAY_MCP_TOOLS family "sell-shipping"',
    );
  });

  test('lists only read tools in read-only mode', async () => {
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

  test('marks reads as read-only and deletes as destructive', async () => {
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

  test('gets an inventory item with the SKU encoded in the path', async () => {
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

  test('puts the inventory item as a JSON document', async () => {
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

  test('sends only the offer filters that were given', async () => {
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

  test('creates an auction with the AddItem call as Trading XML', async () => {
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

  test('ends a fixed price listing with EndFixedPriceItem and the default reason', async () => {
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

  test('returns eBay Trading errors as a tool error', async () => {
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

  test('rejects a call without the required SKU', async () => {
    const calls = stubEbayFetch({});
    const connection = await connectToEbayServer();

    const callReply = await connection.sendMcpRequest('tools/call', {
      name: 'ebay_get_inventory_item',
      arguments: {},
    });

    expect(callReply).toMatchObject({ result: { isError: true } });
    expect(calls).toHaveLength(0);
  });

  test('sends snake case query names for camel case arguments', async () => {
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

  test('calls the apiz host for payment disputes', async () => {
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

  test('searches active listings with an application token and snake case query names', async () => {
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

  interface BrowseCallCase {
    toolName: string;
    toolArguments: Record<string, unknown>;
    expectedMethod: string;
    expectedUrl: string;
    /** The JSON document eBay should get, or null for a GET. */
    expectedDocument: string | null;
  }

  const BROWSE_CALL_CASES: BrowseCallCase[] = [
    {
      toolName: 'ebay_get_item',
      toolArguments: { itemId: 'v1|110587051479|0', fieldgroups: 'COMPACT' },
      expectedMethod: 'GET',
      expectedUrl:
        'https://api.sandbox.ebay.com/buy/browse/v1/item/v1%7C110587051479%7C0?fieldgroups=COMPACT',
      expectedDocument: null,
    },
    {
      toolName: 'ebay_get_item_by_legacy_id',
      toolArguments: { legacyItemId: '110587051479', legacyVariationId: '42' },
      expectedMethod: 'GET',
      expectedUrl:
        'https://api.sandbox.ebay.com/buy/browse/v1/item/get_item_by_legacy_id?legacy_item_id=110587051479&legacy_variation_id=42',
      expectedDocument: null,
    },
    {
      toolName: 'ebay_get_items_by_item_group',
      toolArguments: { itemGroupId: '110587051479' },
      expectedMethod: 'GET',
      expectedUrl:
        'https://api.sandbox.ebay.com/buy/browse/v1/item/get_items_by_item_group?item_group_id=110587051479',
      expectedDocument: null,
    },
    {
      toolName: 'ebay_search_by_image',
      toolArguments: {
        limit: '5',
        searchByImageRequest: { image: 'aW1hZ2U=' },
      },
      expectedMethod: 'POST',
      expectedUrl:
        'https://api.sandbox.ebay.com/buy/browse/v1/item_summary/search_by_image?limit=5',
      expectedDocument: '{"image":"aW1hZ2U="}',
    },
    {
      toolName: 'ebay_check_compatibility',
      toolArguments: {
        itemId: 'v1|110587051479|0',
        compatibilityPayload: {
          compatibilityProperties: [{ name: 'Year', value: '2019' }],
        },
      },
      expectedMethod: 'POST',
      expectedUrl:
        'https://api.sandbox.ebay.com/buy/browse/v1/item/v1%7C110587051479%7C0/check_compatibility',
      expectedDocument:
        '{"compatibilityProperties":[{"name":"Year","value":"2019"}]}',
    },
  ];

  test.each(
    BROWSE_CALL_CASES,
  )('sends $toolName to Buy Browse with an application token', async ({
    toolName,
    toolArguments,
    expectedMethod,
    expectedUrl,
    expectedDocument,
  }) => {
    const calls = stubEbayFetch({});
    const connection = await connectToEbayServer();

    await connection.sendMcpRequest('tools/call', {
      name: toolName,
      arguments: toolArguments,
    });

    const [tokenCall, browseCall] = calls;
    expect(await tokenCall?.text()).toContain('grant_type=client_credentials');
    expect(browseCall?.method).toBe(expectedMethod);
    expect(browseCall?.url).toBe(expectedUrl);

    const isPostCall = expectedDocument != null;

    if (isPostCall) {
      expect(await browseCall?.text()).toBe(expectedDocument);
    }
  });

  test('refuses an item id of .. before calling eBay', async () => {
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

  test('rejects an item lookup without an item id before calling eBay', async () => {
    const calls = stubEbayFetch({});
    const connection = await connectToEbayServer();

    const callReply = await connection.sendMcpRequest('tools/call', {
      name: 'ebay_get_item',
      arguments: {},
    });

    expect(callReply).toMatchObject({ result: { isError: true } });
    expect(calls).toHaveLength(0);
  });

  test('asks for an application token for public taxonomy calls', async () => {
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
