/** Sends a call to eBay and reads what comes back: errors, JSON, retry waits, and file names. */
import { Buffer } from 'node:buffer';

import { cleanEbayErrorMessage } from './error-message.js';

/** How many times to send one call when eBay answers 429 Too Many Requests. */
const MAX_TRIES = 3;
/** A longer Retry-After fails at once instead of holding the tool call. */
const LONGEST_RETRY_WAIT_SECONDS = 10;

/**
 * How long one try of an eBay call may take, reading the reply included.
 * With 3 tries and retry waits, one tool call can take about 3.5 minutes at most.
 */
export const CALL_TIMEOUT_MILLISECONDS = 60_000;
/** Uploads and downloads move whole files, so each try gets longer. */
export const FILE_TRANSFER_TIMEOUT_MILLISECONDS = 600_000;

const MEBIBYTE = 1024 * 1024;
/** The largest JSON, XML or token reply this server reads. */
export const MAX_DOCUMENT_BYTES = 20 * MEBIBYTE;
/** The largest file a download tool saves. */
export const MAX_DOWNLOAD_BYTES = 200 * MEBIBYTE;
/** An error reply is cut to this size rather than refused. */
const MAX_ERROR_BYTES = 64 * 1024;

/** The statuses the Fetch standard follows as a redirect. */
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

/** The bytes read from a reply, cut at the limit, and whether eBay sent more. */
interface CollectedReplyBytes {
  replyBytes: Uint8Array;
  isOverLimit: boolean;
}

interface EbayFetch {
  url: URL;
  fetchSettings: RequestInit;
  callName: string;
  timeoutMilliseconds: number;
}

/** The error for a call that failed on the way; a timeout says so, and no headers are shown. */
function createFailedCallError(error: unknown, callName: string): Error {
  if (error instanceof Error && error.name == 'TimeoutError') {
    return new Error(`eBay took too long to answer ${callName}`);
  }

  return new Error(`eBay request failed for ${callName}`, { cause: error });
}

/**
 * Sends the call, and gives up when sending and reading the reply take longer than the timeout.
 * A redirect is refused, not followed: following it would send the call, and some headers, to an address eBay did not name in this server.
 */
export async function fetchEbayReply({
  url,
  fetchSettings,
  callName,
  timeoutMilliseconds,
}: EbayFetch): Promise<Response> {
  let ebayReply: Response;

  try {
    ebayReply = await fetch(url, {
      ...fetchSettings,
      signal: AbortSignal.timeout(timeoutMilliseconds),
      // Set after the spread so a caller cannot turn following back on.
      redirect: 'manual',
    });
  } catch (error) {
    throw createFailedCallError(error, callName);
  }

  if (REDIRECT_STATUSES.has(ebayReply.status)) {
    await ebayReply.body?.cancel();
    throw new Error(
      `eBay answered ${callName} with a redirect (${ebayReply.status}), which this server does not follow`,
    );
  }

  return ebayReply;
}

/** Reads the reply up to maxBytes, and stops reading once eBay sends more. */
async function collectReplyBytes(
  ebayReply: Response,
  maxBytes: number,
  callName: string,
): Promise<CollectedReplyBytes> {
  if (ebayReply.body == null) {
    return { replyBytes: new Uint8Array(), isOverLimit: false };
  }

  // Content-Length counts the bytes as sent, which compression only makes smaller.
  const declaredByteCount = Number(ebayReply.headers.get('content-length'));

  if (declaredByteCount > maxBytes) {
    await ebayReply.body.cancel();
    return { replyBytes: new Uint8Array(), isOverLimit: true };
  }

  const replyChunks: Uint8Array[] = [];
  let collectedByteCount = 0;

  try {
    for await (const replyChunk of ebayReply.body) {
      replyChunks.push(replyChunk);
      collectedByteCount += replyChunk.byteLength;

      if (collectedByteCount > maxBytes) {
        // Leaving the loop also tells eBay to stop sending.
        break;
      }
    }
  } catch (error) {
    throw createFailedCallError(error, callName);
  }

  return {
    replyBytes: Buffer.concat(replyChunks).subarray(0, maxBytes),
    isOverLimit: collectedByteCount > maxBytes,
  };
}

/** Reads the whole reply, or throws when it is larger than maxBytes. */
export async function loadReplyBytes(
  ebayReply: Response,
  maxBytes: number,
  callName: string,
): Promise<Uint8Array> {
  const collectedReply = await collectReplyBytes(ebayReply, maxBytes, callName);

  if (collectedReply.isOverLimit) {
    throw new Error(
      `eBay's reply to ${callName} is larger than ${maxBytes / MEBIBYTE} MiB`,
    );
  }

  return collectedReply.replyBytes;
}

/** Reads the whole reply as UTF-8, or throws when it is larger than maxBytes. */
export async function loadReplyString(
  ebayReply: Response,
  maxBytes: number,
  callName: string,
): Promise<string> {
  const replyBytes = await loadReplyBytes(ebayReply, maxBytes, callName);
  return Buffer.from(replyBytes).toString('utf8');
}

/** Sends a token request and returns eBay's token reply, or throws eBay's reason. */
export async function fetchTokenReply(
  tokenUrl: URL,
  tokenRequest: RequestInit,
  callName: string,
): Promise<unknown> {
  const ebayReply = await fetchEbayReply({
    url: tokenUrl,
    fetchSettings: tokenRequest,
    callName,
    timeoutMilliseconds: CALL_TIMEOUT_MILLISECONDS,
  });
  const successfulReply = await requireSuccessfulReply(ebayReply, callName);

  return parseReplyDocument(successfulReply, callName);
}

/** Returns the reply when eBay accepted the call, and throws eBay's cleaned, shortened reason when not. */
export async function requireSuccessfulReply(
  ebayReply: Response,
  callName: string,
): Promise<Response> {
  if (ebayReply.ok) {
    return ebayReply;
  }

  const collectedReason = await collectReplyBytes(
    ebayReply,
    MAX_ERROR_BYTES,
    callName,
  );
  const failureReason = Buffer.from(collectedReason.replyBytes).toString(
    'utf8',
  );
  const cleanedReason = cleanEbayErrorMessage(failureReason);

  throw new Error(
    `eBay returned ${ebayReply.status} for ${callName}: ${cleanedReason}`,
  );
}

export async function parseReplyDocument(
  ebayReply: Response,
  callName: string,
): Promise<unknown> {
  const serializedReply = await loadReplyString(
    ebayReply,
    MAX_DOCUMENT_BYTES,
    callName,
  );

  if (serializedReply == '') {
    return null;
  }

  try {
    const replyDocument: unknown = JSON.parse(serializedReply);
    return replyDocument;
  } catch {
    // The parser's message quotes part of the reply, so it is left out.
    throw new Error(`eBay returned unreadable JSON for ${callName}`);
  }
}

/** Seconds to wait before trying a 429 call again, or null to stop trying. */
export function calculateRetryWaitSeconds(
  ebayReply: Response,
  tryNumber: number,
): number | null {
  if (ebayReply.status != 429 || tryNumber >= MAX_TRIES) {
    return null;
  }

  // Wait 1 second after the first try and 2 after the second, unless eBay says how long.
  let waitSeconds = tryNumber;
  const retryAfter = ebayReply.headers.get('retry-after') ?? '';
  const retryAfterSeconds = Number(retryAfter);
  // Retry-After may also be a date; only a whole number of seconds is used.
  const hasRetryAfterSeconds =
    retryAfter.trim() != '' &&
    Number.isInteger(retryAfterSeconds) &&
    retryAfterSeconds >= 0;

  if (hasRetryAfterSeconds) {
    waitSeconds = retryAfterSeconds;
  }

  if (waitSeconds > LONGEST_RETRY_WAIT_SECONDS) {
    return null;
  }

  return waitSeconds;
}

/** Reads the name in a header such as: attachment; filename="report.tsv" */
export function readDownloadFileName(
  ebayReply: Response,
  fallbackFileName: string,
): string {
  const disposition = ebayReply.headers.get('content-disposition') ?? '';
  const fileNamePart = disposition
    .split(';')
    .map(function trimPart(part) {
      return part.trim();
    })
    .find(function isFileNamePart(part) {
      return part.toLowerCase().startsWith('filename=');
    });

  if (fileNamePart == null) {
    return fallbackFileName;
  }

  const suggestedFileName = fileNamePart
    .slice('filename='.length)
    .replaceAll('"', '')
    .trim();

  if (suggestedFileName == '') {
    return fallbackFileName;
  }

  return suggestedFileName;
}
