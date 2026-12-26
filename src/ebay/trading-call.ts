/** Writes a Trading API request as XML and reads eBay's XML reply. */
import XMLBuilder from 'fast-xml-builder';
import { XMLParser } from 'fast-xml-parser';

import {
  DIGITS,
  hasOnlyCharacters,
  LOWERCASE_LETTERS,
  UPPERCASE_LETTERS,
} from '../characters.js';
import { cleanEbayErrorMessage } from './error-message.js';

export const TRADING_PATH = '/ws/api.dll';
/** The Trading API version this server's requests are written for. */
const TRADING_COMPATIBILITY_LEVEL = '1451';
const TRADING_NAMESPACE = 'urn:ebay:apis:eBLBaseComponents';

/** Trading calls name the eBay site by number instead of the marketplace ID. */
const TRADING_SITE_IDS: Record<string, string> = {
  EBAY_AT: '16',
  EBAY_AU: '15',
  EBAY_BE: '23',
  EBAY_CA: '2',
  EBAY_CH: '193',
  EBAY_DE: '77',
  EBAY_ES: '186',
  EBAY_FR: '71',
  EBAY_GB: '3',
  EBAY_HK: '201',
  EBAY_IE: '205',
  EBAY_IN: '203',
  EBAY_IT: '101',
  EBAY_MY: '207',
  EBAY_NL: '146',
  EBAY_PH: '211',
  EBAY_PL: '212',
  EBAY_SG: '216',
  EBAY_US: '0',
};

// Attributes such as currencyID are written and read as "@_currencyID".
const tradingXmlBuilder = new XMLBuilder({ ignoreAttributes: false });
const tradingXmlParser = new XMLParser({
  ignoreAttributes: false,
  removeNSPrefix: true,
  // Keep IDs such as 0123 or 110553286797 as eBay sent them.
  parseTagValue: false,
});

/** The headers that tell eBay which Trading call this is and for which site. */
export function createTradingHeaders(
  callName: string,
  marketplaceId: string,
): Record<string, string> {
  const siteId = TRADING_SITE_IDS[marketplaceId];

  if (siteId == null) {
    throw new Error(
      `The Trading API has no site for EBAY_MARKETPLACE_ID ${marketplaceId}`,
    );
  }

  return {
    'Content-Type': 'text/xml',
    Accept: 'text/xml',
    'X-EBAY-API-CALL-NAME': callName,
    'X-EBAY-API-COMPATIBILITY-LEVEL': TRADING_COMPATIBILITY_LEVEL,
    'X-EBAY-API-SITEID': siteId,
  };
}

const FIRST_NAME_CHARACTERS = `${UPPERCASE_LETTERS}${LOWERCASE_LETTERS}_`;
const NAME_CHARACTERS = `${FIRST_NAME_CHARACTERS}${DIGITS}.-`;
const ATTRIBUTE_PREFIX = '@_';
const TEXT_KEY = '#text';

/** True for the XML names this server writes: a letter or _, then letters, digits, _, . or -. */
function isPlainElementName(elementName: string): boolean {
  const firstCharacter = elementName.charAt(0);

  return (
    elementName != '' &&
    hasOnlyCharacters(firstCharacter, FIRST_NAME_CHARACTERS) &&
    hasOnlyCharacters(elementName, NAME_CHARACTERS)
  );
}

/**
 * Throws when a field name would not be a plain XML element or attribute name.
 * The XML builder writes names as given, so a name such as "a><Evil" would change the request.
 */
function requireSafeFieldName(fieldName: string): void {
  if (fieldName == TEXT_KEY) {
    return;
  }

  let elementName = fieldName;

  if (fieldName.startsWith(ATTRIBUTE_PREFIX)) {
    elementName = fieldName.slice(ATTRIBUTE_PREFIX.length);
  }

  // The request's own namespace is set here; a field may not replace or add one.
  const isNamespace = elementName.startsWith('xmlns');

  if (isNamespace || !isPlainElementName(elementName)) {
    throw new Error(`Trading request field name "${fieldName}" is not allowed`);
  }
}

/**
 * Throws when an attribute value has & or <. The XML builder escapes both, but Trading
 * attributes such as currencyID and unit never need them, so refusing them keeps markup out.
 */
function requireSafeAttributeValue(
  fieldName: string,
  fieldValue: unknown,
): void {
  if (typeof fieldValue != 'string') {
    return;
  }

  if (fieldValue.includes('&') || fieldValue.includes('<')) {
    throw new Error(
      `Trading request attribute "${fieldName}" cannot hold & or <`,
    );
  }
}

/** Walks every object and list in the fields and checks each name and attribute value. */
function requireSafeRequestFields(requestFields: unknown): void {
  if (Array.isArray(requestFields)) {
    for (const listedField of requestFields) {
      requireSafeRequestFields(listedField);
    }

    return;
  }

  if (!isXmlElement(requestFields)) {
    return;
  }

  for (const [fieldName, fieldValue] of Object.entries(requestFields)) {
    requireSafeFieldName(fieldName);

    if (fieldName.startsWith(ATTRIBUTE_PREFIX)) {
      requireSafeAttributeValue(fieldName, fieldValue);
    }

    requireSafeRequestFields(fieldValue);
  }
}

/** Wraps the call's fields in <CallNameRequest>, the shape every Trading call takes. */
export function createTradingRequestXml(
  callName: string,
  requestFields: Record<string, unknown>,
): string {
  if (!isPlainElementName(callName)) {
    throw new Error(`Trading call name "${callName}" is not allowed`);
  }

  requireSafeRequestFields(requestFields);

  const requestXml = tradingXmlBuilder.build({
    [`${callName}Request`]: {
      '@_xmlns': TRADING_NAMESPACE,
      ...requestFields,
    },
  });

  return `<?xml version="1.0" encoding="utf-8"?>${requestXml}`;
}

/** The parts of an <Errors> element this server reads. */
interface TradingErrorElement {
  LongMessage?: unknown;
  ShortMessage?: unknown;
  ErrorCode?: unknown;
}

/** The reply fields every Trading call returns, plus the call's own fields. */
export interface TradingReplyFields {
  Ack?: unknown;
  Errors?: unknown;
  [fieldName: string]: unknown;
}

function isXmlElement(
  candidate: unknown,
): candidate is Record<string, unknown> {
  return (
    typeof candidate == 'object' &&
    candidate != null &&
    !Array.isArray(candidate)
  );
}

/** eBay sends one <Errors> element or several; this lists each one's message. */
function listTradingErrorMessages(tradingErrors: unknown): string[] {
  const errorList: unknown[] = [tradingErrors].flat();
  const errorMessages: string[] = [];

  for (const tradingError of errorList) {
    if (isXmlElement(tradingError)) {
      const errorElement: TradingErrorElement = tradingError;
      const errorMessage = String(
        errorElement.LongMessage ?? errorElement.ShortMessage,
      );
      const errorCode = String(errorElement.ErrorCode);
      errorMessages.push(
        `${cleanEbayErrorMessage(errorMessage)} (code ${cleanEbayErrorMessage(errorCode)})`,
      );
    }
  }

  return errorMessages;
}

/** A bulk call answers with one container per item, such as EndItemResponseContainer, and each has its own errors. */
function listBulkItemErrorMessages(replyFields: TradingReplyFields): string[] {
  const errorMessages: string[] = [];

  for (const [fieldName, fieldValue] of Object.entries(replyFields)) {
    if (fieldName.endsWith('ResponseContainer')) {
      const itemReplies: unknown[] = [fieldValue].flat();

      for (const itemReply of itemReplies.filter(isXmlElement)) {
        const { CorrelationID: correlationId, Errors: itemErrors } = itemReply;
        const itemName = cleanEbayErrorMessage(String(correlationId));
        const itemMessages = listTradingErrorMessages(itemErrors);

        if (itemMessages.length > 0) {
          errorMessages.push(`${itemName}: ${itemMessages.join(', ')}`);
        }
      }
    }
  }

  return errorMessages;
}

/** Returns the fields inside <CallNameResponse>, or throws eBay's errors when the call failed. */
export function readTradingReply(
  callName: string,
  replyXml: string,
): TradingReplyFields {
  const parsedReply: unknown = tradingXmlParser.parse(replyXml);
  let replyElement: unknown = null;

  if (isXmlElement(parsedReply)) {
    replyElement = parsedReply[`${callName}Response`];
  }

  if (!isXmlElement(replyElement)) {
    throw new Error(`eBay returned no ${callName}Response`);
  }

  const replyFields: TradingReplyFields = replyElement;

  // Ack is Success, Warning, Failure, or PartialFailure. A partial failure is returned, so the caller sees which items of a bulk call went through.
  if (replyFields.Ack == 'Failure') {
    const errorMessages = [
      ...listTradingErrorMessages(replyFields.Errors),
      ...listBulkItemErrorMessages(replyFields),
    ];

    throw new Error(`eBay refused ${callName}: ${errorMessages.join('; ')}`);
  }

  return replyFields;
}
