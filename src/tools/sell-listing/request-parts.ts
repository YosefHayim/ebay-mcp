import { randomUUID } from 'node:crypto';

export const WARNINGS = 'warnings { warningCode warningMessage }';

export const FEES_AND_WARNINGS = `
      listingFees { listingFeeType feeAmount { value currency } promotionalDiscount { value currency } }
      ${WARNINGS}`;

/** Why eBay refused a listing, with the path of each wrong field. */
export const VIOLATIONS_AND_WARNINGS = `
      errorCode
      errorMessage
      violations { violationCode violationDescription inputPath additionalInformation { name value } }
      ${WARNINGS}`;

/** eBay wants 32 hexadecimal characters, which is a UUID without its dashes. */
export function createIdempotencyKey(): string {
  return randomUUID().replaceAll('-', '');
}
