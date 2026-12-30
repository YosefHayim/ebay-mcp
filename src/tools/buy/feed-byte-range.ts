/** The Range a Buy Feed download asks for, checked so one chunk stays within eBay's 100 MB limit. */
import { string } from 'zod';

import { DIGITS, hasOnlyCharacters } from '../../characters.js';

// eBay: "Maximum: 100 MB (10MB in the Sandbox)" per Range request.
const MAX_FEED_CHUNK_BYTES = 104_857_600;
const RANGE_PREFIX = 'bytes=';
const MAX_BYTE_POSITION_DIGITS = 12;

function isBytePosition(positionText: string): boolean {
  return (
    positionText != '' &&
    positionText.length <= MAX_BYTE_POSITION_DIGITS &&
    hasOnlyCharacters(positionText, DIGITS)
  );
}

/** True when the range looks like bytes=0-10485759, reads forward, and asks for at most 100 MB. */
export function isFeedByteRangeAllowed(byteRange: string): boolean {
  if (!byteRange.startsWith(RANGE_PREFIX)) {
    return false;
  }

  const bytePositions = byteRange.slice(RANGE_PREFIX.length).split('-');

  if (bytePositions.length != 2 || !bytePositions.every(isBytePosition)) {
    return false;
  }

  const [firstByte, lastByte] = bytePositions;
  const chunkBytes = Number(lastByte) - Number(firstByte) + 1;

  return chunkBytes > 0 && chunkBytes <= MAX_FEED_CHUNK_BYTES;
}

export const feedByteRange = string()
  .min(1)
  .refine(isFeedByteRangeAllowed, {
    error: 'range must look like bytes=0-10485759 and ask for at most 100 MB',
  })
  .describe(
    'The part of the gzip file to download, such as bytes=0-10485759. At most 100 MB (10 MB in the sandbox) per call.',
  );

/** The headers a feed download sends: the chunk it asks for, and the file type eBay should return. */
export function createFeedDownloadHeaders(
  byteRange: string | undefined,
  acceptedMediaTypes: string,
): Record<string, string> {
  if (byteRange == null) {
    return { Accept: acceptedMediaTypes };
  }

  return { Accept: acceptedMediaTypes, Range: byteRange };
}
