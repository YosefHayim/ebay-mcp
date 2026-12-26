/** The Trading, Post-Order and Merchandising tools, which load only when EBAY_MCP_TOOLS names them. */
import { XMLParser } from 'fast-xml-parser';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { array, looseObject, record, string, unknown } from 'zod';

import { createMerchandisingHeaders } from './ebay/merchandising-call.js';
import {
  connectToEbayServer,
  EVERY_TOOL,
  stubEbayFetch,
} from './testing/mcp-connection.js';
import { MERCHANDISING_CALLS } from './testing/merchandising-calls.js';
import { POST_ORDER_CALLS } from './testing/post-order-calls.js';
import { POST_ORDER_RETURN_CALLS } from './testing/post-order-return-calls.js';
import { TRADING_ACCOUNT_CALLS } from './testing/trading-account-calls.js';
import { TRADING_LISTING_CALLS } from './testing/trading-listing-calls.js';
import { TRADING_MESSAGE_CALLS } from './testing/trading-message-calls.js';
import { TRADING_OPTIONAL_FIELD_CALLS } from './testing/trading-optional-field-calls.js';
import type { ToolSelection } from './server.js';
import { pickToolFamilies } from './tools/tool-families.js';

const requestXmlParser = new XMLParser({
  ignoreAttributes: false,
  parseTagValue: false,
});
const requestXmlShape = record(string(), record(string(), unknown()));
const toolListShape = looseObject({
  result: looseObject({
    tools: array(
      looseObject({
        name: string(),
        inputSchema: looseObject({
          properties: record(string(), unknown()).optional(),
        }),
      }),
    ),
  }),
});

const OLDER_TOOLS: ToolSelection = {
  toolFamilies: pickToolFamilies([
    'older-apis',
    'trading-bidding',
    'trading-tokens',
  ]),
  isReadOnly: false,
};

/** Names of the older tools that only read. */
const READING_NAMES = [
  'ebay_get_',
  'ebay_trading_get_',
  'ebay_merchandising_get_',
  'ebay_search_',
  'ebay_verify_',
  'ebay_check_',
  'ebay_confirm_identity',
];

/** Reads the fields a Trading call sent, without the XML namespace every call carries. */
function readSentFields(
  requestXml: string,
  callName: string,
): Record<string, unknown> {
  const { [`${callName}Request`]: sentFields = {} } = requestXmlShape.parse(
    requestXmlParser.parse(requestXml),
  );
  const { '@_xmlns': _namespace, ...callFields } = sentFields;

  return callFields;
}

describe('older eBay APIs', function describeOlderApis() {
  afterEach(function restoreGlobalsAfterOlderApiCall() {
    vi.unstubAllGlobals();
  });

  test.each([
    ...TRADING_LISTING_CALLS,
    ...TRADING_MESSAGE_CALLS,
    ...TRADING_ACCOUNT_CALLS,
    ...TRADING_OPTIONAL_FIELD_CALLS,
  ])('$toolName sends $callName with every field it was given', async function sendsEveryGivenTradingField({
    toolName,
    toolArguments,
    callName,
    sentFields,
  }) {
    const calls = stubEbayFetch({});
    const connection = await connectToEbayServer(EVERY_TOOL);

    await connection.sendMcpRequest('tools/call', {
      name: toolName,
      arguments: toolArguments,
    });

    const tradingCall = calls.at(-1);
    const requestXml = (await tradingCall?.text()) ?? '';
    expect(tradingCall?.headers.get('X-EBAY-API-CALL-NAME')).toBe(callName);
    expect(readSentFields(requestXml, callName)).toEqual(sentFields);
  });

  test('uploads a picture with the sign-in the picture service accepts', async function uploadsPictureWithAcceptedSignIn() {
    const calls = stubEbayFetch({});
    const connection = await connectToEbayServer(EVERY_TOOL);

    await connection.sendMcpRequest('tools/call', {
      name: 'ebay_upload_site_hosted_pictures',
      arguments: { externalPictureUrl: 'https://example.com/lens.jpg' },
    });

    const pictureCall = calls.at(-1);
    expect(pictureCall?.headers.get('Authorization')).toBe('IAF user-token');
  });

  test.each([
    ...POST_ORDER_CALLS,
    ...POST_ORDER_RETURN_CALLS,
  ])('$toolName sends $sentCall with the sign-in Post-Order accepts', async function sendsPostOrderCallWithAcceptedSignIn({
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

    const [, postOrderCall] = calls;
    expect(callReply).not.toMatchObject({ result: { isError: true } });
    expect(`${postOrderCall?.method} ${postOrderCall?.url}`).toBe(sentCall);
    expect(postOrderCall?.headers.get('Authorization')).toBe('IAF user-token');

    const sentText = await postOrderCall?.text();

    if (sentDocument == null) {
      expect(sentText).toBe('');
    } else {
      expect(JSON.parse(sentText ?? '')).toEqual(sentDocument);
    }
  });

  test.each(
    MERCHANDISING_CALLS,
  )('$toolName sends the app key instead of a seller sign-in', async function sendsAppKeyToMerchandising({
    toolName,
    toolArguments,
    sentCall,
    sentDocument,
  }) {
    const calls = stubEbayFetch({});
    const connection = await connectToEbayServer(EVERY_TOOL);

    await connection.sendMcpRequest('tools/call', {
      name: toolName,
      arguments: toolArguments,
    });

    const [tokenCall, merchandisingCall] = calls;
    expect(await tokenCall?.text()).toContain('client_credentials');
    expect(`${merchandisingCall?.method} ${merchandisingCall?.url}`).toBe(
      sentCall,
    );
    expect(merchandisingCall?.headers.get('EBAY-SOA-CONSUMER-ID')).toBe(
      'client-id',
    );
    expect(merchandisingCall?.headers.get('X-EBAY-SOA-GLOBAL-ID')).toBe(
      'EBAY-US',
    );
    expect(await merchandisingCall?.json()).toEqual(sentDocument);
  });

  test('returns the items Merchandising found', async function returnsMerchandisingItems() {
    stubEbayFetch({
      getSimilarItemsResponse: {
        ack: 'Success',
        itemRecommendations: { item: [{ itemId: '110', title: 'Lens' }] },
      },
    });
    const connection = await connectToEbayServer(EVERY_TOOL);

    const callReply = await connection.sendMcpRequest('tools/call', {
      name: 'ebay_merchandising_get_similar_items',
      arguments: { itemId: '110' },
    });

    expect(callReply).not.toMatchObject({ result: { isError: true } });
    expect(JSON.stringify(callReply)).toContain('Lens');
  });

  test.each([
    ['EBAY_GB', 'EBAY-GB'],
    ['EBAY_CA', 'EBAY-ENCA'],
    ['EBAY_BE', 'EBAY-FRBE'],
  ])('asks Merchandising for %s as the site %s', function asksMerchandisingForSite(marketplaceId, siteName) {
    const merchandisingHeaders = createMerchandisingHeaders('getVersion', {
      marketplaceId,
      clientId: 'client-id',
    });

    expect(merchandisingHeaders).toMatchObject({
      'X-EBAY-SOA-GLOBAL-ID': siteName,
    });
  });

  test("shows eBay's reason when Merchandising refuses the whole request", async function showsRefusedMerchandisingRequest() {
    stubEbayFetch({
      errorMessage: [{ error: [{ message: 'App key is not valid.' }] }],
    });
    const connection = await connectToEbayServer(EVERY_TOOL);

    const callReply = await connection.sendMcpRequest('tools/call', {
      name: 'ebay_merchandising_get_version',
      arguments: {},
    });

    expect(callReply).toMatchObject({ result: { isError: true } });
    expect(JSON.stringify(callReply)).toContain('App key is not valid.');
  });

  test("shows eBay's reason when Merchandising refuses a call", async function showsRefusedMerchandisingCall() {
    stubEbayFetch({
      getSimilarItemsResponse: {
        ack: 'Failure',
        errorMessage: { error: [{ message: 'Item not found.' }] },
      },
    });
    const connection = await connectToEbayServer(EVERY_TOOL);

    const callReply = await connection.sendMcpRequest('tools/call', {
      name: 'ebay_merchandising_get_similar_items',
      arguments: { itemId: '110' },
    });

    expect(callReply).toMatchObject({ result: { isError: true } });
    expect(JSON.stringify(callReply)).toContain('Item not found.');
  });

  test.each([
    'ebay_revoke_token',
    'ebay_get_token_status',
  ])("%s never sends the seller's own sign-in, so it can't revoke it", async function neverSendsSellerSignIn(toolName) {
    const calls = stubEbayFetch({});
    const connection = await connectToEbayServer(EVERY_TOOL);

    await connection.sendMcpRequest('tools/call', {
      name: toolName,
      arguments: { authToken: 'older-token' },
    });

    const [tokenCall, tradingCall] = calls;
    expect(calls).toHaveLength(2);
    expect(await tokenCall?.text()).toContain('client_credentials');
    expect(tradingCall?.headers.get('X-EBAY-API-IAF-TOKEN')).toBeNull();
    expect(await tradingCall?.text()).toContain('older-token');
  });

  test('older-apis turns on the older APIs, but no bidding and no token tools', function turnsOnOlderApisWithoutBidding() {
    const familyNames = pickToolFamilies(['older-apis']).map(
      function pickFamilyName(family) {
        return family.familyName;
      },
    );

    expect(familyNames).toEqual([
      'trading-other-calls',
      'post-order',
      'merchandising',
    ]);
  });

  test('shows only tools that read in read-only mode', async function showsOnlyReadingOlderTools() {
    const connection = await connectToEbayServer({
      ...OLDER_TOOLS,
      isReadOnly: true,
    });

    const listReply = await connection.sendMcpRequest('tools/list', {});

    const { tools } = toolListShape.parse(listReply).result;
    const olderTools = tools.filter(function isOlderTool(tool) {
      return tool.name != 'ebay_ping';
    });
    const changingTools = olderTools.filter(function hasNoReadingName(tool) {
      return !READING_NAMES.some(function startsName(readingName) {
        return tool.name.startsWith(readingName);
      });
    });
    expect(olderTools.length).toBeGreaterThan(0);
    expect(changingTools).toEqual([]);
  });

  test('tries every argument of every older tool', async function triesEveryOlderToolArgument() {
    const connection = await connectToEbayServer(OLDER_TOOLS);
    const callExamples = [
      ...TRADING_LISTING_CALLS,
      ...TRADING_MESSAGE_CALLS,
      ...TRADING_ACCOUNT_CALLS,
      ...TRADING_OPTIONAL_FIELD_CALLS,
      ...POST_ORDER_CALLS,
      ...POST_ORDER_RETURN_CALLS,
      ...MERCHANDISING_CALLS,
    ];

    const listReply = await connection.sendMcpRequest('tools/list', {});

    const { tools } = toolListShape.parse(listReply).result;
    const untriedArguments: string[] = [];

    for (const tool of tools) {
      const toolExamples = callExamples.filter(function isForTool(example) {
        return example.toolName == tool.name;
      });

      for (const argumentName of Object.keys(
        tool.inputSchema.properties ?? {},
      )) {
        const isTried = toolExamples.some(function hasArgument(example) {
          return argumentName in example.toolArguments;
        });

        if (!isTried) {
          untriedArguments.push(`${tool.name} ${argumentName}`);
        }
      }
    }

    expect(untriedArguments).toEqual([]);
  });
});
