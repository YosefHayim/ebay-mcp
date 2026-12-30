import { describe, afterEach, expect, test, vi } from 'vitest';
import {
  connectToEbayServer,
  stubTradingFetch,
} from '../../testing/mcp-connection.js';

describe('eBay MCP server', function describeEbayMcpServer() {
  afterEach(function restoreStubsAfterServerTest() {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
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
});
