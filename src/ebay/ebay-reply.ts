/** Sends a call to eBay and reads what comes back: query fields, errors, JSON, retry waits, and file names. */

export type QueryField = string | number | boolean | undefined;

/** How many times to send one call when eBay answers 429 Too Many Requests. */
const MOST_TRIES = 3;
/** A longer Retry-After fails at once instead of holding the tool call. */
const LONGEST_RETRY_WAIT_SECONDS = 10;

export function addQueryFields(
  url: URL,
  query: Record<string, QueryField>,
): void {
  for (const [fieldName, fieldSetting] of Object.entries(query)) {
    const isFieldGiven = fieldSetting != null;

    if (isFieldGiven) {
      url.searchParams.set(fieldName, String(fieldSetting));
    }
  }
}

export async function fetchEbayReply(
  url: URL,
  fetchSettings: RequestInit,
  callName: string,
): Promise<Response> {
  let ebayReply: Response;

  try {
    ebayReply = await fetch(url, fetchSettings);
  } catch (error) {
    throw new Error(`eBay request failed for ${callName}`, { cause: error });
  }

  return ebayReply;
}

/** Sends a token request and returns eBay's token reply, or throws eBay's reason. */
export async function fetchTokenReply(
  tokenUrl: URL,
  tokenRequest: RequestInit,
  callName: string,
): Promise<unknown> {
  const ebayReply = await rejectFailedReply(
    await fetchEbayReply(tokenUrl, tokenRequest, callName),
    callName,
  );
  return readEbayDocument(ebayReply, callName);
}

/** Returns the reply when eBay accepted the call, and throws eBay's reason when not. */
export async function rejectFailedReply(
  ebayReply: Response,
  callName: string,
): Promise<Response> {
  if (!ebayReply.ok) {
    const failureReason = await ebayReply.text();
    throw new Error(
      `eBay returned ${ebayReply.status} for ${callName}: ${failureReason}`,
    );
  }

  return ebayReply;
}

export async function readEbayDocument(
  ebayReply: Response,
  callName: string,
): Promise<unknown> {
  const serializedReply = await ebayReply.text();
  const isEmptyReply = serializedReply == '';

  if (isEmptyReply) {
    return null;
  }

  try {
    return JSON.parse(serializedReply) as unknown;
  } catch (error) {
    throw new Error(`eBay returned unreadable JSON for ${callName}`, {
      cause: error,
    });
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
