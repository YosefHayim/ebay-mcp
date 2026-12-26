import type { EbayCredentials } from '../environment.js';

export type QueryField = string | number | boolean | undefined;

/** Creates the address of an eBay call on the sandbox or production site, with the query fields that are given. */
export function createEbayUrl(
  site: EbayCredentials['site'],
  host: string,
  endpointPath: string,
  query?: Record<string, QueryField>,
): URL {
  let siteDomain = 'ebay.com';
  const isSandboxSite = site == 'sandbox';

  if (isSandboxSite) {
    siteDomain = 'sandbox.ebay.com';
  }

  const ebayUrl = new URL(`https://${host}.${siteDomain}${endpointPath}`);
  // The URL parser drops . and .. path parts, which encodeURIComponent leaves as they are, so an id of .. would reach another eBay call.
  const isPathChanged = ebayUrl.pathname != endpointPath;

  if (isPathChanged) {
    throw new Error(
      `The eBay call path ${endpointPath} has a . or .. part, so it is refused.`,
    );
  }

  const hasQuery = query != null;

  if (!hasQuery) {
    return ebayUrl;
  }

  for (const [fieldName, fieldSetting] of Object.entries(query)) {
    const isFieldGiven = fieldSetting != null;

    if (isFieldGiven) {
      ebayUrl.searchParams.set(fieldName, String(fieldSetting));
    }
  }

  return ebayUrl;
}
