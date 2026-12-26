import { describe, expect, test } from 'vitest';

import {
  createTradingHeaders,
  createTradingRequestXml,
  readTradingReply,
} from './trading-call.js';

describe('createTradingRequestXml', function describeTradingRequestXml() {
  test('wraps the fields in the call request with escaped text and attributes', function wrapsAndEscapesTradingFields() {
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

describe('createTradingRequestXml field checks', function describeTradingFieldChecks() {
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
  ])('rejects the field name %j, even inside a list', function rejectsInvalidFieldName(fieldName) {
    function createWithBadName(): void {
      createTradingRequestXml('GetItem', {
        Item: [{ ItemID: '1' }, { [fieldName]: 'x' }],
      });
    }

    expect(createWithBadName).toThrow(
      `Trading request field name "${fieldName}" is not allowed`,
    );
  });

  test('rejects a call name that is not a plain element name', function rejectsInvalidCallName() {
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
  ])('rejects the attribute value %j', function rejectsInvalidAttributeValue(currencyId) {
    function createWithBadAttribute(): void {
      createTradingRequestXml('AddItem', {
        Item: { StartPrice: { '#text': '1', '@_currencyID': currencyId } },
      });
    }

    expect(createWithBadAttribute).toThrow(
      'Trading request attribute "@_currencyID" cannot hold & or <',
    );
  });

  test('escapes closing tags inside a text value', function escapesClosingTags() {
    const requestXml = createTradingRequestXml('GetItem', {
      ItemID: '</ItemID><Evil/>',
    });

    expect(requestXml).toContain(
      '<ItemID>&lt;/ItemID&gt;&lt;Evil/&gt;</ItemID>',
    );
  });
});

describe('createTradingHeaders', function describeTradingHeaders() {
  test('names the call and the site number', function namesCallAndSiteNumber() {
    const tradingHeaders = createTradingHeaders('GetItem', 'EBAY_GB');

    expect(tradingHeaders).toMatchObject({
      'Content-Type': 'text/xml',
      'X-EBAY-API-CALL-NAME': 'GetItem',
      'X-EBAY-API-SITEID': '3',
    });
  });

  test('rejects a marketplace the Trading API has no site for', function rejectsMarketplaceWithoutTradingSite() {
    function createHeadersForUnknownSite(): void {
      createTradingHeaders('GetItem', 'EBAY_XX');
    }

    expect(createHeadersForUnknownSite).toThrow(
      'The Trading API has no site for EBAY_MARKETPLACE_ID EBAY_XX',
    );
  });
});

describe('readTradingReply', function describeTradingReply() {
  test('returns the reply fields and keeps IDs as text', function keepsReplyIdsAsText() {
    const replyXml =
      '<?xml version="1.0" encoding="UTF-8"?>' +
      '<GetItemResponse xmlns="urn:ebay:apis:eBLBaseComponents">' +
      '<Ack>Warning</Ack><Item><ItemID>0110553286797</ItemID></Item>' +
      '</GetItemResponse>';

    const replyFields = readTradingReply('GetItem', replyXml);

    expect(replyFields).toMatchObject({
      Ack: 'Warning',
      Item: { ItemID: '0110553286797' },
    });
  });

  test('returns the whole reply when only some items of a bulk call failed', function returnsReplyWithSomeFailedItems() {
    const replyXml =
      '<EndItemsResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>PartialFailure</Ack>' +
      '<EndItemResponseContainer><CorrelationID>1</CorrelationID></EndItemResponseContainer>' +
      '<Errors><LongMessage>Auction ended.</LongMessage><ErrorCode>1047</ErrorCode></Errors>' +
      '</EndItemsResponse>';

    const replyFields = readTradingReply('EndItems', replyXml);

    expect(JSON.stringify(replyFields)).toContain('"CorrelationID":"1"');
    expect(JSON.stringify(replyFields)).toContain('Auction ended.');
  });

  test("says why each item failed when all of a bulk call's items failed", function explainsWhenAllBulkItemsFail() {
    const replyXml =
      '<EndItemsResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Failure</Ack>' +
      '<Errors><LongMessage>Errors in Input Data.</LongMessage><ErrorCode>400</ErrorCode></Errors>' +
      '<EndItemResponseContainer><CorrelationID>110</CorrelationID><Errors><LongMessage>Auction ended.</LongMessage><ErrorCode>1047</ErrorCode></Errors></EndItemResponseContainer>' +
      '<EndItemResponseContainer><CorrelationID>111</CorrelationID><Errors><LongMessage>Not your item.</LongMessage><ErrorCode>300</ErrorCode></Errors></EndItemResponseContainer>' +
      '</EndItemsResponse>';

    function pickFailedReply(): void {
      readTradingReply('EndItems', replyXml);
    }

    expect(pickFailedReply).toThrow(
      'eBay refused EndItems: Errors in Input Data. (code 400); 110: Auction ended. (code 1047); 111: Not your item. (code 300)',
    );
  });

  test('throws every eBay error message when the call failed', function throwsEveryEbayErrorMessage() {
    const replyXml =
      '<EndItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Failure</Ack>' +
      '<Errors><ShortMessage>Short one.</ShortMessage><LongMessage>Auction ended.</LongMessage><ErrorCode>1047</ErrorCode></Errors>' +
      '<Errors><ShortMessage>Bad ID.</ShortMessage><ErrorCode>17</ErrorCode></Errors>' +
      '</EndItemResponse>';

    function pickFailedReply(): void {
      readTradingReply('EndItem', replyXml);
    }

    expect(pickFailedReply).toThrow(
      'eBay refused EndItem: Auction ended. (code 1047); Bad ID. (code 17)',
    );
  });

  test('removes hidden characters from eBay error messages', function removesHiddenCharactersFromErrors() {
    const replyXml =
      '<EndItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Failure</Ack>' +
      '<Errors><LongMessage>Auction\u001B[8m ended\u202E.</LongMessage><ErrorCode>10\u200B47</ErrorCode></Errors>' +
      '</EndItemResponse>';

    function pickFailedReply(): void {
      readTradingReply('EndItem', replyXml);
    }

    expect(pickFailedReply).toThrow(
      'eBay refused EndItem: Auction[8m ended. (code 1047)',
    );
  });

  test('throws when the reply is not for the call that was sent', function throwsOnReplyForOtherCall() {
    function pickOtherReply(): void {
      readTradingReply('GetItem', '<html>Service unavailable</html>');
    }

    expect(pickOtherReply).toThrow('eBay returned no GetItemResponse');
  });
});
