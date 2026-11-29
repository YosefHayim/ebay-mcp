// biome-ignore-all lint/style/useExportsLast: explicit exports at declaration
import { McpServer } from '@modelcontextprotocol/server';
import { object } from 'zod';

import type { EbayCall, EbayClient, EbayRoute } from './ebay-client.js';
import { ebayRoutes } from './ebay-routes.js';
import { routeSchema } from './ebay-route-schema.js';

interface ToolFields {
  [name: string]: unknown;
  document?: unknown;
}

// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: keep path and query handling together
export function fillRoutePath(route: EbayRoute, fields: ToolFields): string {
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

export function registerEbayRoutes(
  server: McpServer,
  client: EbayClient,
  claimedToolNames: ReadonlySet<string> = new Set(),
): void {
  for (const route of ebayRoutes) {
    const isClaimed = claimedToolNames.has(route.toolName);

    if (isClaimed == false) {
      server.registerTool(
        route.toolName,
        { description: route.description, inputSchema: routeSchema(route) },
        // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: keep generic route execution together
        async (input: ToolFields) => {
          const path = fillRoutePath(route, input);
          const headerFields: Record<string, string> = {};

          for (const field of route.fields) {
            if (field.place == 'header') {
              const stored = input[field.name];
              const isMissing = stored == null || stored == '';

              if (isMissing) {
                if (field.required) {
                  throw new Error(`${field.name} is missing`);
                }
              } else {
                headerFields[field.name] = String(stored);
              }
            }
          }

          let document: unknown = null;

          if (route.sendsDocument) {
            const supplied = input.document;

            if (supplied != null) {
              document = supplied;
            } else if (route.documentRequired) {
              throw new Error('document is missing');
            }
          }

          const call: EbayCall = {
            method: route.method,
            path,
            tokenKind: route.tokenKind,
            host: route.host,
            document,
            headerFields: Object.keys(headerFields).length === 0 ? null : headerFields,
          };
          const reply = await client.sendJson(call);
          const text = JSON.stringify(reply, null, 2);

          return {
            content: [{ type: 'text' as const, text }],
          };
        },
      );
    }
  }
}

export function createServer(client: EbayClient): McpServer {
  const server = new McpServer({ name: 'ebay', version: '3.0.0' });

  function ping() {
    return {
      content: [{ type: 'text' as const, text: 'ebay-mcp' }],
    };
  }

  server.registerTool(
    'ebay_ping',
    {
      description: 'Check that the server is connected.',
      inputSchema: object({}),
    },
    ping,
  );

  client.registerTools(server);
  registerEbayRoutes(server, client, client.inventory.toolNames);

  return server;
}
