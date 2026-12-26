/** Names a sent request the way ebay-operations.json does, so a test can compare the two. */
import { Kind, parse } from 'graphql';
import { looseObject, string } from 'zod';

const graphqlRequestShape = looseObject({ query: string() });

/** True for the same path, where a part such as {campaign_id} in eBay's path fits any id. */
function fitsEbayPath(sentPath: string, ebayPath: string): boolean {
  const sentParts = sentPath.split('/');
  const ebayParts = ebayPath.split('/');

  // The tools end three addresses with a slash, which eBay reads as the same address.
  if (sentParts.length == ebayParts.length + 1 && sentPath.endsWith('/')) {
    sentParts.pop();
  }

  if (sentParts.length != ebayParts.length) {
    return false;
  }

  return ebayParts.every(function fitsSentPart(ebayPart, position) {
    return ebayPart.startsWith('{') || ebayPart == sentParts[position];
  });
}

/** The first field a GraphQL request asks for, such as createListing. */
function findGraphqlOperation(graphqlQuery: string): string {
  const [operation] = parse(graphqlQuery).definitions;

  if (operation?.kind != Kind.OPERATION_DEFINITION) {
    return 'unknown';
  }

  const [firstField] = operation.selectionSet.selections;

  if (firstField?.kind != Kind.FIELD) {
    return 'unknown';
  }

  return firstField.name.value;
}

/** Returns eBay's own name for the call when the request fits it, and the request as it was sent when it doesn't. */
export async function describeEbayCall(
  request: Request,
  ebayCall: string,
): Promise<string> {
  const { hostname, pathname } = new URL(request.url);

  if (pathname == '/ws/api.dll') {
    return `Trading ${request.headers.get('X-EBAY-API-CALL-NAME')}`;
  }

  if (pathname == '/MerchandisingService') {
    return `Merchandising ${request.headers.get('X-EBAY-SOA-OPERATION-NAME')}`;
  }

  if (hostname.startsWith('graphqlapi')) {
    const { query } = graphqlRequestShape.parse(await request.json());
    return `GraphQL ${findGraphqlOperation(query)}`;
  }

  const [ebayMethod, ebayPath = ''] = ebayCall.split(' ');

  if (request.method == ebayMethod && fitsEbayPath(pathname, ebayPath)) {
    return ebayCall;
  }

  return `${request.method} ${pathname}`;
}
