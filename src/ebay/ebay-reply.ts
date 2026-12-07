/** Sends a call to eBay and reads what comes back: errors, JSON, retry waits, and file names. */
import { Buffer } from 'node:buffer';

import { cleanEbayErrorMessage } from './ebay-error-message.js';

/** How many times to send one call when eBay answers 429 Too Many Requests. */
const MOST_TRIES = 3;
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
export const MOST_DOCUMENT_BYTES = 20 * MEBIBYTE;
/** The largest file a download tool saves. */
export const MOST_DOWNLOAD_BYTES = 200 * MEBIBYTE;
/** An error reply is cut to this size rather than refused. */
const MOST_ERROR_BYTES = 64 * 1024;

/** The bytes read from a reply, cut at the limit, and whether eBay sent more. */
interface CollectedReplyBytes {
  replyBytes: Uint8Array;
  isOverLimit: boolean;
}

function isTimeoutError(error: unknown): boolean {
  const isError = error instanceof Error;
  return isError && error.name == 'TimeoutError';
}

/** The error for a call that failed on the way; a timeout says so, and no headers are shown. */
function createFailedCallError(error: unknown, callName: string): Error {
  if (isTimeoutError(error)) {
    return new Error(`eBay took too long to answer ${callName}`);
  }

  return new Error(`eBay request failed for ${callName}`, { cause: error });
}

/** The statuses the Fetch standard follows as a redirect. */
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

/**
 * Sends the call, and gives up when sending and reading the reply take longer than the timeout.
 * A redirect is refused, not followed: following it would send the call, and some headers, to an address eBay did not name in this server.
 */
export async function fetchEbayReply(
  url: URL,
  fetchSettings: RequestInit,
  callName: string,
  timeoutMilliseconds: number,
): Promise<Response> {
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

  const isRedirect = REDIRECT_STATUSES.has(ebayReply.status);

  if (isRedirect) {
    await ebayReply.body?.cancel();
    throw new Error(
      `eBay answered ${callName} with a redirect (${ebayReply.status}), which this server does not follow`,
    );
  }

  return ebayReply;
}

/** Reads the reply up to mostBytes, and stops reading once eBay sends more. */
async function collectReplyBytes(
  ebayReply: Response,
  mostBytes: number,
  callName: string,
): Promise<CollectedReplyBytes> {
  const declaredLength = ebayReply.headers.get('content-length');
  // Content-Length counts the bytes as sent, which compression only makes smaller.
  const isDeclaredOverLimit =
    declaredLength != null && Number(declaredLength) > mostBytes;

  if (isDeclaredOverLimit) {
    await ebayReply.body?.cancel();
    return { replyBytes: new Uint8Array(), isOverLimit: true };
  }

  const replyReader = ebayReply.body?.getReader();
  const hasReplyBody = replyReader != null;

  if (!hasReplyBody) {
    return { replyBytes: new Uint8Array(), isOverLimit: false };
  }

  const replyChunks: Uint8Array[] = [];
  let collectedByteCount = 0;

  try {
    for (;;) {
      // biome-ignore lint/performance/noAwaitInLoops: a stream is read one chunk after another.
      const readStep = await replyReader.read();

      if (readStep.done) {
        break;
      }

      replyChunks.push(readStep.value);
      collectedByteCount += readStep.value.byteLength;
      const isOverLimit = collectedByteCount > mostBytes;

      if (isOverLimit) {
        await replyReader.cancel();
        const keptBytes = Buffer.concat(replyChunks).subarray(0, mostBytes);
        return { replyBytes: keptBytes, isOverLimit: true };
      }
    }
  } catch (error) {
    throw createFailedCallError(error, callName);
  }

  return { replyBytes: Buffer.concat(replyChunks), isOverLimit: false };
}

/** Reads the whole reply, or throws when it is larger than mostBytes. */
export async function loadReplyBytes(
  ebayReply: Response,
  mostBytes: number,
  callName: string,
): Promise<Uint8Array> {
  const collectedReply = await collectReplyBytes(
    ebayReply,
    mostBytes,
    callName,
  );

  if (collectedReply.isOverLimit) {
    throw new Error(
      `eBay's reply to ${callName} is larger than ${mostBytes / MEBIBYTE} MiB`,
    );
  }

  return collectedReply.replyBytes;
}

/** Reads the whole reply as UTF-8, or throws when it is larger than mostBytes. */
export async function loadReplyString(
  ebayReply: Response,
  mostBytes: number,
  callName: string,
): Promise<string> {
  const replyBytes = await loadReplyBytes(ebayReply, mostBytes, callName);
  return Buffer.from(replyBytes).toString('utf8');
}

/** Sends a token request and returns eBay's token reply, or throws eBay's reason. */
export async function fetchTokenReply(
  tokenUrl: URL,
  tokenRequest: RequestInit,
  callName: string,
): Promise<unknown> {
  const ebayReply = await requireSuccessfulReply(
    await fetchEbayReply(
      tokenUrl,
      tokenRequest,
      callName,
      CALL_TIMEOUT_MILLISECONDS,
    ),
    callName,
  );
  return parseReplyDocument(ebayReply, callName);
}

/** Returns the reply when eBay accepted the call, and throws eBay's cleaned, shortened reason when not. */
export async function requireSuccessfulReply(
  ebayReply: Response,
  callName: string,
): Promise<Response> {
  if (!ebayReply.ok) {
    const collectedReason = await collectReplyBytes(
      ebayReply,
      MOST_ERROR_BYTES,
      callName,
    );
    const failureReason = cleanEbayErrorMessage(
      Buffer.from(collectedReason.replyBytes).toString('utf8'),
    );
    throw new Error(
      `eBay returned ${ebayReply.status} for ${callName}: ${failureReason}`,
    );
  }

  return ebayReply;
}

export async function parseReplyDocument(
  ebayReply: Response,
  callName: string,
): Promise<unknown> {
  const serializedReply = await loadReplyString(
    ebayReply,
    MOST_DOCUMENT_BYTES,
    callName,
  );
  const isEmptyReply = serializedReply == '';

  if (isEmptyReply) {
    return null;
  }

  try {
    return JSON.parse(serializedReply) as unknown;
  } catch {
    // The parser's message quotes part of the reply, so it is left out.
    throw new Error(`eBay returned unreadable JSON for ${callName}`);
  }
}

/** Seconds to wait before trying a 429 call again, or null to stop trying. */
export function pickRetryWaitSeconds(
  ebayReply: Response,
  tryNumber: number,
): number | null {
  const isRateLimited = ebayReply.status == 429;
  const hasTriesLeft = tryNumber < MOST_TRIES;

  if (!(isRateLimited && hasTriesLeft)) {
    return null;
  }

  // Wait 1 second after the first try and 2 after the second, unless eBay says how long.
  let waitSeconds = 2 ** (tryNumber - 1);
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

  const isWaitTooLong = waitSeconds > LONGEST_RETRY_WAIT_SECONDS;

  if (isWaitTooLong) {
    return null;
  }

  return waitSeconds;
}

/** Picks the name in a header such as: attachment; filename="report.tsv" */
export function pickDownloadFileName(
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
  const hasFileNamePart = fileNamePart != null;

  if (!hasFileNamePart) {
    return fallbackFileName;
  }

  const suggestedFileName = fileNamePart
    .slice('filename='.length)
    .replaceAll('"', '')
    .trim();
  const hasSuggestedFileName = suggestedFileName != '';

  if (hasSuggestedFileName) {
    return suggestedFileName;
  }

  return fallbackFileName;
}
