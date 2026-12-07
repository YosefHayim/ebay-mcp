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
