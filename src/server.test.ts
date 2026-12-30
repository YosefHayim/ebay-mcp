import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { LATEST_PROTOCOL_VERSION } from '@modelcontextprotocol/server';
import { describe, afterEach, expect, test, vi } from 'vitest';
import { BUYER_ACTIONS } from './testing/buyer-actions.js';
import { CHECKOUT_CALLS } from './testing/checkout-calls.js';
import {
  connectToEbayServer,
  EVERY_TOOL,
  type McpConnection,
  stubEbayFetch,
  listTools,
  stubTradingFetch,
} from './testing/mcp-connection.js';
import { SELLER_REST_CALLS } from './testing/seller-rest-calls.js';
import { listOperations, SELLER_ACTIONS } from './testing/seller-actions.js';
import { pickToolFamilies } from './tools/tool-families.js';

async function listToolNames(connection: McpConnection): Promise<string[]> {
  const tools = await listTools(connection);

  return tools.map(function pickToolName(tool) {
    return tool.name;
  });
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

    const tools = await listTools(connection);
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
      arguments: { sku: 'shoe-1', marketplaceId: 'EBAY_US', limit: 10 },
    });

    const [, offerCall] = calls;
    expect(offerCall?.url).toBe(
      'https://api.sandbox.ebay.com/sell/inventory/v1/offer?limit=10&marketplace_id=EBAY_US&sku=shoe-1',
    );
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
