import { XMLParser } from 'fast-xml-parser';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { record, string, unknown } from 'zod';

import {
  connectToEbayServer,
  EVERY_TOOL,
  stubEbayFetch,
} from '../../testing/mcp-connection.js';

const requestXmlParser = new XMLParser({ parseTagValue: false });
const requestXmlShape = record(string(), unknown());

const OPTIONAL_LISTS = [
  {
    toolName: 'ebay_get_my_messages',
    baseArguments: { detailLevel: 'ReturnHeaders' },
    listArguments: { messageIds: ['5001'] },
    elementName: 'MessageIDs',
    sentElement: { MessageID: '5001' },
  },
  {
    toolName: 'ebay_get_my_messages',
    baseArguments: { detailLevel: 'ReturnHeaders' },
    listArguments: { externalMessageIds: ['7001'] },
    elementName: 'ExternalMessageIDs',
    sentElement: { ExternalMessageID: '7001' },
  },
  {
    toolName: 'ebay_trading_get_orders',
    baseArguments: { numberOfDays: 3 },
    listArguments: { orderIds: ['110-220'] },
    elementName: 'OrderIDArray',
    sentElement: { OrderID: '110-220' },
  },
  {
    toolName: 'ebay_get_seller_transactions',
    baseArguments: { numberOfDays: 3 },
    listArguments: { skus: ['RED-1'] },
    elementName: 'SKUArray',
    sentElement: { SKU: 'RED-1' },
  },
  {
    toolName: 'ebay_fetch_token',
    baseArguments: { secretId: 'secret-1' },
    listArguments: { username: 'test_seller' },
    elementName: 'RequesterCredentials',
    sentElement: { Username: 'test_seller' },
  },
];

async function sendAndReadXmlFields(
  toolName: string,
  toolArguments: Record<string, unknown>,
) {
  const calls = stubEbayFetch({});
  const connection = await connectToEbayServer(EVERY_TOOL);

  await connection.sendMcpRequest('tools/call', {
    name: toolName,
    arguments: toolArguments,
  });

  const requestXml = (await calls.at(-1)?.text()) ?? '';
  const parsedXml = requestXmlShape.parse(requestXmlParser.parse(requestXml));
  const [sentFields] = Object.entries(parsedXml)
    .filter(function isTradingRequest([elementName]) {
      return elementName.endsWith('Request');
    })
    .map(function toFields([, fields]) {
      return fields;
    });

  return sentFields;
}

describe('optional Trading elements', function describeOptionalElements() {
  afterEach(function restoreFetch() {
    vi.unstubAllGlobals();
  });

  test.each(
    OPTIONAL_LISTS,
  )('$toolName sends $elementName only when it is given', async function sendsElementOnlyWhenGiven({
    toolName,
    baseArguments,
    listArguments,
    elementName,
    sentElement,
  }) {
    const fieldsWithList = await sendAndReadXmlFields(toolName, {
      ...baseArguments,
      ...listArguments,
    });
    const fieldsWithoutList = await sendAndReadXmlFields(
      toolName,
      baseArguments,
    );

    expect(fieldsWithList).toHaveProperty(elementName, sentElement);
    expect(fieldsWithoutList).toBeDefined();
    expect(fieldsWithoutList).not.toHaveProperty(elementName);
  });
});
