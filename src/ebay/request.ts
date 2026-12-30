/** One call to eBay as the tool files describe it, and the headers it is sent with. */
import type { EbayCredentials } from '../environment.js';
import type { TokenKind } from './sign-in/access-token.js';
import type { SignatureHeaders } from './sign-in/signature.js';
import type { QueryField } from './url.js';

export interface EbayRequest {
  method: string;
  path: string;
  tokenKind: TokenKind;
  /** The application token scope, from a constant in the tool file and never from tool input. Defaults to the base scope. */
  applicationScope?: string;
  /** The eBay host name, such as apix; a constant in the tool file and never from tool input. */
  host?: string;
  /** The word before the token in the Authorization header. The Post-Order API takes only IAF. Defaults to Bearer. */
  tokenPrefix?: 'Bearer' | 'IAF';
  query?: Record<string, QueryField>;
  document?: unknown;
  /** Headers the call needs; they cannot replace the token, marketplace or buyer location headers. */
  extraHeaders?: Record<string, string>;
  /** True for Buy calls that take X-EBAY-C-ENDUSERCTX, which then carries EBAY_BUYER_LOCATION when it is set. */
  takesBuyerLocation?: boolean;
}

interface RequestHeaderSources {
  ebayRequest: EbayRequest;
  mediaTypeHeaders: Record<string, string>;
  credentials: EbayCredentials;
  accessToken: string;
  /** Null when the seller has no signing key. */
  signatureHeaders: SignatureHeaders | null;
}

export function createRequestHeaders({
  ebayRequest,
  mediaTypeHeaders,
  credentials,
  accessToken,
  signatureHeaders,
}: RequestHeaderSources): Headers {
  const tokenPrefix = ebayRequest.tokenPrefix ?? 'Bearer';

  // The call's own headers go first, so they cannot replace the token or the marketplace.
  const headers = new Headers({
    Accept: 'application/json',
    'Accept-Language': credentials.contentLanguage,
    'Content-Language': credentials.contentLanguage,
    ...mediaTypeHeaders,
    ...ebayRequest.extraHeaders,
    Authorization: `${tokenPrefix} ${accessToken}`,
    'X-EBAY-C-MARKETPLACE-ID': credentials.marketplaceId,
    ...signatureHeaders,
  });

  if (
    ebayRequest.takesBuyerLocation == true &&
    credentials.buyerLocation != null
  ) {
    // eBay reads the location as one encoded value, such as contextualLocation=country%3DUS%2Czip%3D19406.
    const encodedLocation = encodeURIComponent(credentials.buyerLocation);
    headers.set('X-EBAY-C-ENDUSERCTX', `contextualLocation=${encodedLocation}`);
  }

  return headers;
}
