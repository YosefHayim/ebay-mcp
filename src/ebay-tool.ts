// biome-ignore-all lint/style/useExportsLast: explicit exports at declaration
import type { McpServer } from '@modelcontextprotocol/server';

import type { EbayCall, EbayClient, EbayHost, HttpMethod, TokenKind } from './ebay-client.js';
import { ebayRoutes } from './ebay-routes.js';
import { routeSchema } from './ebay-route-schema.js';

type FieldKind = 'string' | 'number' | 'integer' | 'boolean';
type FieldPlace = 'path' | 'query' | 'header';

export interface RouteField {
  name: string;
  kind: FieldKind;
  place: FieldPlace;
  required: boolean;
  description: string;
  minimum?: number;
  maximum?: number;
}

export interface EbayRoute {
  toolName: string;
  description: string;
  method: HttpMethod;
  host: EbayHost;
  path: string;
  tokenKind: TokenKind;
  fields: RouteField[];
  sendsDocument: boolean;
  documentRequired: boolean;
  contentType: string | null;
}

interface RouteFields {
  [name: string]: unknown;
  document?: unknown;
}

export interface ToolInput {
  [name: string]: unknown;
  sku?: string;
  document?: unknown;
  limit?: string;
  offset?: string;
  format?: string;
  marketplace_id?: string;
  inventoryItemGroupKey?: string;
  listingId?: string;
  offerId?: string;
  merchantLocationKey?: string;
}

export function registerTool(
  server: McpServer,
  toolName: string,
  handler: (input: ToolInput) => Promise<unknown>,
): void {
  const route = ebayRoutes.find((candidate) => candidate.toolName === toolName);

  if (route == null) {
    throw new Error(`Missing generated route ${toolName}`);
  }

  const inputSchema = routeSchema(route);

  server.registerTool(
    route.toolName,
    { description: route.description, inputSchema },
    async (input) => {
      const reply = await handler(input);
      const text = JSON.stringify(reply, null, 2);

      return {
        content: [{ type: 'text' as const, text }],
      };
    },
  );
}

// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: keep path and query handling together
export function fillRoutePath(route: EbayRoute, fields: RouteFields): string {
  const search = new URLSearchParams();
  let { path } = route;

  for (const field of route.fields) {
    const stored = fields[field.name];
    const isMissing = stored == null || stored == '';

    if (field.place == 'path') {
      if (isMissing) {
        throw new Error(`${field.name} is missing`);
      }

      path = path.replaceAll(`{${field.name}}`, encodeURIComponent(String(stored)));
    } else if (field.place == 'query') {
      if (isMissing == false) {
        search.set(field.name, String(stored));
      } else if (field.required) {
        throw new Error(`${field.name} is missing`);
      }
    }
  }

  const query = search.toString();
  return query == '' ? path : `${path}?${query}`;
}

// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: keep route execution in one place
function runRoute(client: EbayClient, route: EbayRoute, fields: RouteFields): Promise<unknown> {
  const path = fillRoutePath(route, fields);
  const headers: Record<string, string> = {};

  for (const field of route.fields) {
    if (field.place == 'header') {
      const stored = fields[field.name];

      if (stored == null || stored == '') {
        if (field.required) {
          throw new Error(`${field.name} is missing`);
        }
      } else {
        headers[field.name] = String(stored);
      }
    }
  }

  const hasDocument = route.sendsDocument;
  let document: unknown = null;

  if (hasDocument) {
    const supplied = fields.document;

    if (supplied != null) {
      document = supplied;
    } else if (route.documentRequired) {
      throw new Error('document is missing');
    }
  }

  const headerFields = Object.keys(headers).length === 0 ? null : headers;
  const call: EbayCall = {
    method: route.method,
    path,
    tokenKind: route.tokenKind,
    host: route.host,
    document,
    contentType: hasDocument ? route.contentType : null,
    headerFields,
  };

  return client.sendJson(call);
}

export function registerEbayRoutes(
  server: McpServer,
  client: EbayClient,
  claimedToolNames: ReadonlySet<string> = new Set(),
): void {
  for (const route of ebayRoutes) {
    const isClaimed = claimedToolNames.has(route.toolName);

    if (isClaimed == false) {
      registerTool(server, route.toolName, (input) => runRoute(client, route, input));
    }
  }
}
