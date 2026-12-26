import { describe, expect, test } from 'vitest';

import {
  createTradingHeaders,
  createTradingRequestXml,
  pickTradingReply,
} from './trading-call.js';

describe('createTradingRequestXml', () => {
  test('wraps the fields in the call request with escaped text and attributes', () => {
    const requestXml = createTradingRequestXml('AddFixedPriceItem', {
      Item: {
        Title: 'Mugs <2> & "cups"',
        StartPrice: { '#text': '9.99', '@_currencyID': 'USD' },
        PictureDetails: {
          PictureURL: ['https://a.example/1.jpg', 'https://a.example/2.jpg'],
        },
        ConditionID: undefined,
      },
    });

    expect(requestXml).toBe(
      '<?xml version="1.0" encoding="utf-8"?>' +
        '<AddFixedPriceItemRequest xmlns="urn:ebay:apis:eBLBaseComponents">' +
        '<Item><Title>Mugs &lt;2&gt; &amp; &quot;cups&quot;</Title>' +
        '<StartPrice currencyID="USD">9.99</StartPrice>' +
        '<PictureDetails><PictureURL>https://a.example/1.jpg</PictureURL>' +
        '<PictureURL>https://a.example/2.jpg</PictureURL></PictureDetails>' +
        '</Item></AddFixedPriceItemRequest>',
    );
  });
});

describe('createTradingRequestXml field checks', () => {
  test.each([
    ['a<b'],
    ['?x'],
    ['x:y'],
    [''],
    ['@_xmlns'],
    ['@_xmlns:evil'],
    ['@_a b'],
    ['1a'],
    ['-a'],
    ['.a'],
    ['é'],
  ])('rejects the field name %j, even inside a list', (fieldName) => {
    function createWithBadName(): void {
      createTradingRequestXml('GetItem', {
        Item: [{ ItemID: '1' }, { [fieldName]: 'x' }],
      });
    }

    expect(createWithBadName).toThrow(
      `Trading request field name "${fieldName}" is not allowed`,
    );
  });

  test('rejects a call name that is not a plain element name', () => {
    function createWithBadCallName(): void {
      createTradingRequestXml('GetItem><Evil', {});
    }

    expect(createWithBadCallName).toThrow(
      'Trading call name "GetItem><Evil" is not allowed',
    );
  });

  test.each([
    ['USD&x'],
    ['<x'],
  ])('rejects the attribute value %j', (currencyId) => {
    function createWithBadAttribute(): void {
      createTradingRequestXml('AddItem', {
        Item: { StartPrice: { '#text': '1', '@_currencyID': currencyId } },
      });
    }

    expect(createWithBadAttribute).toThrow(
      'Trading request attribute "@_currencyID" cannot hold & or <',
    );
  });

  test('escapes closing tags inside a text value', () => {
    const requestXml = createTradingRequestXml('GetItem', {
      ItemID: '</ItemID><Evil/>',
    });

    expect(requestXml).toContain(
      '<ItemID>&lt;/ItemID&gt;&lt;Evil/&gt;</ItemID>',
    );
  });
});

describe('createTradingHeaders', () => {
  test('names the call, the site number, and the user token', () => {
    const tradingHeaders = createTradingHeaders(
      'GetItem',
      'EBAY_GB',
      'user-token',
    );

    expect(tradingHeaders).toMatchObject({
      'Content-Type': 'text/xml',
      'X-EBAY-API-CALL-NAME': 'GetItem',
      'X-EBAY-API-IAF-TOKEN': 'user-token',
      'X-EBAY-API-SITEID': '3',
    });
  });

  test('rejects a marketplace the Trading API has no site for', () => {
    function createHeadersForUnknownSite(): void {
      createTradingHeaders('GetItem', 'EBAY_XX', 'user-token');
    }

    expect(createHeadersForUnknownSite).toThrow(
      'The Trading API has no site for EBAY_MARKETPLACE_ID EBAY_XX',
    );
  });
});

describe('pickTradingReply', () => {
  test('returns the reply fields and keeps IDs as text', () => {
    const replyXml =
      '<?xml version="1.0" encoding="UTF-8"?>' +
      '<GetItemResponse xmlns="urn:ebay:apis:eBLBaseComponents">' +
      '<Ack>Warning</Ack><Item><ItemID>0110553286797</ItemID></Item>' +
      '</GetItemResponse>';

    const replyFields = pickTradingReply('GetItem', replyXml);

    expect(replyFields).toMatchObject({
      Ack: 'Warning',
      Item: { ItemID: '0110553286797' },
    });
  });

  test('throws every eBay error message when the call failed', () => {
    const replyXml =
      '<EndItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Failure</Ack>' +
      '<Errors><ShortMessage>Short one.</ShortMessage><LongMessage>Auction ended.</LongMessage><ErrorCode>1047</ErrorCode></Errors>' +
      '<Errors><ShortMessage>Bad ID.</ShortMessage><ErrorCode>17</ErrorCode></Errors>' +
      '</EndItemResponse>';

    function pickFailedReply(): void {
      pickTradingReply('EndItem', replyXml);
    }

    expect(pickFailedReply).toThrow(
      'eBay refused EndItem: Auction ended. (code 1047); Bad ID. (code 17)',
    );
  });

  test('removes hidden characters from eBay error messages', () => {
    const replyXml =
      '<EndItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Failure</Ack>' +
      '<Errors><LongMessage>Auction\u001B[8m ended\u202E.</LongMessage><ErrorCode>10\u200B47</ErrorCode></Errors>' +
      '</EndItemResponse>';

    function pickFailedReply(): void {
      pickTradingReply('EndItem', replyXml);
    }

    expect(pickFailedReply).toThrow(
      'eBay refused EndItem: Auction[8m ended. (code 1047)',
    );
  });

  test('throws when the reply is not for the call that was sent', () => {
    function pickOtherReply(): void {
      pickTradingReply('GetItem', '<html>Service unavailable</html>');
    }

    expect(pickOtherReply).toThrow('eBay returned no GetItemResponse');
  });
});
