/** The Range a Buy Feed download asks for, checked so one chunk stays within eBay's 100 MB limit. */
import { string } from 'zod';

// eBay: "Maximum: 100 MB (10MB in the Sandbox)" per Range request.
const MOST_FEED_CHUNK_BYTES = 104_857_600;
// Matches bytes=first-last, such as bytes=0-10485759, and the two numbers in it.
const BYTE_RANGE_PATTERN = /^bytes=(\d{1,12})-(\d{1,12})$/u;

/** True when the range reads forward and asks for at most 100 MB. */
export function isFeedByteRangeAllowed(byteRange: string): boolean {
  const rangeParts = BYTE_RANGE_PATTERN.exec(byteRange);
  const isRangeShaped = rangeParts != null;

  if (!isRangeShaped) {
    return false;
  }

  const firstByte = Number(rangeParts[1]);
  const lastByte = Number(rangeParts[2]);
  const chunkBytes = lastByte - firstByte + 1;
  const isForwardRange = chunkBytes > 0;
  const isWithinChunkLimit = chunkBytes <= MOST_FEED_CHUNK_BYTES;

  return isForwardRange && isWithinChunkLimit;
}

export const feedByteRange = string()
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
  const hasByteRange = byteRange != null;

  if (hasByteRange) {
    return { Accept: acceptedMediaTypes, Range: byteRange };
  }

  return { Accept: acceptedMediaTypes };
}
