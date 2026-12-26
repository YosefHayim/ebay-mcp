/** The Trading, Post-Order and Merchandising tools, which load only when EBAY_MCP_TOOLS names them. */
import { XMLParser } from 'fast-xml-parser';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { record, string, unknown } from 'zod';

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
import { pickToolFamilies } from './tools/tool-families.js';

const requestXmlParser = new XMLParser({
  ignoreAttributes: false,
  parseTagValue: false,
});
const requestXmlShape = record(string(), record(string(), unknown()));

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

describe('older eBay APIs', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test.each([
    ...TRADING_LISTING_CALLS,
    ...TRADING_MESSAGE_CALLS,
    ...TRADING_ACCOUNT_CALLS,
  ])('$toolName sends $callName with every field it was given', async ({
    toolName,
    toolArguments,
    callName,
    sentFields,
  }) => {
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

  test('uploads a picture with the sign-in the picture service accepts', async () => {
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
  ])('$toolName sends $sentCall with the sign-in Post-Order accepts', async ({
    toolName,
    toolArguments,
    sentCall,
    sentDocument,
  }) => {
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
  )('$toolName sends the app key instead of a seller sign-in', async ({
    toolName,
    toolArguments,
    sentCall,
    sentDocument,
  }) => {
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

  test("shows eBay's reason when Merchandising refuses a call", async () => {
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
  ])("%s never sends the seller's own sign-in, so it can't revoke it", async (toolName) => {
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

  test('older-apis turns on the older APIs, but no bidding and no token tools', () => {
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

  test('hides the older tools that change something in read-only mode', async () => {
    const connection = await connectToEbayServer({
      ...EVERY_TOOL,
      isReadOnly: true,
    });

    const listReply = await connection.sendMcpRequest('tools/list', {});

    const shownTools = JSON.stringify(listReply);
    expect(shownTools).toContain('"ebay_get_return"');
    expect(shownTools).toContain('"ebay_get_account"');
    expect(shownTools).not.toContain('"ebay_issue_return_refund"');
    expect(shownTools).not.toContain('"ebay_send_invoice"');
    expect(shownTools).not.toContain('"ebay_place_offer"');
    expect(shownTools).not.toContain('"ebay_fetch_token"');
  });
});
