/** Describes a Merchandising API call and reads its reply, which reports a refused call inside the JSON. */
import { looseObject, record, string, unknown } from 'zod';

import { cleanEbayErrorMessage } from './error-message.js';
import { requireEbayReplyShape } from './reply-shape.js';

export const MERCHANDISING_PATH = '/MerchandisingService';
/** The Merchandising API version this server's requests are written for. */
const MERCHANDISING_VERSION = '1.1.0';

const replyDocumentSchema = record(string(), unknown());
const callReplySchema = looseObject({
  ack: string(),
  errorMessage: unknown().optional(),
});

interface MerchandisingCaller {
  marketplaceId: string;
  clientId: string;
}

/**
 * This API writes EBAY_US as EBAY-US, and adds the language for Canada and Belgium.
 * @see https://developer.ebay.com/devzone/merchandising/docs/CallRef/Enums/GlobalIdList.html
 */
function nameMerchandisingSite(marketplaceId: string): string {
  if (marketplaceId == 'EBAY_CA') {
    return 'EBAY-ENCA';
  }

  if (marketplaceId == 'EBAY_BE') {
    return 'EBAY-FRBE';
  }

  return marketplaceId.replace('_', '-');
}

/**
 * The headers that tell eBay which Merchandising call this is, for which site, and which app asks.
 * @see https://developer.ebay.com/devzone/merchandising/docs/Concepts/MerchandisingAPI_FormatOverview.html
 */
export function createMerchandisingHeaders(
  callName: string,
  { marketplaceId, clientId }: MerchandisingCaller,
): Record<string, string> {
  return {
    'X-EBAY-SOA-OPERATION-NAME': callName,
    'X-EBAY-SOA-SERVICE-VERSION': MERCHANDISING_VERSION,
    'X-EBAY-SOA-REQUEST-DATA-FORMAT': 'JSON',
    'X-EBAY-SOA-RESPONSE-DATA-FORMAT': 'JSON',
    'X-EBAY-SOA-GLOBAL-ID': nameMerchandisingSite(marketplaceId),
    'EBAY-SOA-CONSUMER-ID': clientId,
  };
}

/** Returns the fields inside callNameResponse, or throws eBay's errors when the call failed. */
export function readMerchandisingReply(
  callName: string,
  replyDocument: unknown,
): Record<string, unknown> {
  const repliesByName = requireEbayReplyShape(
    replyDocumentSchema,
    replyDocument,
  );
  const namedReply = repliesByName[`${callName}Response`];

  // eBay answers without the call's own reply when it refuses the whole request, such as for a wrong app key.
  if (namedReply == null) {
    const replyText = JSON.stringify(replyDocument);

    throw new Error(
      `eBay returned no ${callName}Response: ${cleanEbayErrorMessage(replyText)}`,
    );
  }

  const callReply = requireEbayReplyShape(callReplySchema, namedReply);

  if (callReply.ack == 'Failure') {
    const errorDetails = JSON.stringify(callReply.errorMessage ?? callReply);

    throw new Error(
      `eBay refused ${callName}: ${cleanEbayErrorMessage(errorDetails)}`,
    );
  }

  return callReply;
}
