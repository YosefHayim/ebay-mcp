import type { EbayCredentials } from '../environment.js';

export type QueryField = string | number | boolean | undefined;

interface EbayAddress {
  site: EbayCredentials['site'];
  /** The eBay host name, such as api or apiz. */
  host: string;
  endpointPath: string;
  query?: Record<string, QueryField> | undefined;
}

/** Creates the address of an eBay call on the sandbox or production site, with the query fields that are given. */
export function createEbayUrl({
  site,
  host,
  endpointPath,
  query = {},
}: EbayAddress): URL {
  let siteDomain = 'ebay.com';

  if (site == 'sandbox') {
    siteDomain = 'sandbox.ebay.com';
  }

  const ebayUrl = new URL(`https://${host}.${siteDomain}${endpointPath}`);

  // The URL parser drops . and .. path parts, which encodeURIComponent leaves as they are, so an id of .. would reach another eBay call.
  if (ebayUrl.pathname != endpointPath) {
    throw new Error(
      `The eBay call path ${endpointPath} has a . or .. part, so it is refused.`,
    );
  }

  for (const [fieldName, fieldSetting] of Object.entries(query)) {
    if (fieldSetting != null) {
      ebayUrl.searchParams.set(fieldName, String(fieldSetting));
    }
  }

  return ebayUrl;
}
