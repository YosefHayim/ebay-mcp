import type { McpServer } from '@modelcontextprotocol/server';
import { beforeEach, describe, expect, test } from 'vitest';

import type { EbayCall, EbayClient } from './ebay-client.js';
import { EbayClient as Client } from './ebay-client.js';
import { registerEbayRoutes } from './ebay-tool.js';
import { ebayRoutes } from './ebay-routes.js';
import type { EbayCredentials } from './environment.js';
import { SellInventoryApi } from './sell-inventory-api.js';

const inventoryRoutes = ebayRoutes.filter((route) => route.path.startsWith('/sell/inventory/v1/'));

function byName(left: string, right: string): number {
  return left.localeCompare(right);
}

function createHarness() {
  const calls: EbayCall[] = [];
  const client = {
    sendJson(call: EbayCall) {
      calls.push(call);
      return Promise.resolve({ ok: true });
    },
  } as unknown as EbayClient;
  const api = new SellInventoryApi(client);
  return { api, calls, client };
}

describe('SellInventoryApi', () => {
  var harness = createHarness();

  beforeEach(() => {
    harness = createHarness();
  });

  test('the client owns one inventory API object', () => {
    const credentials = {} as EbayCredentials;
    const client = new Client(credentials);

    expect(client.inventory).toBeInstanceOf(SellInventoryApi);
  });

  test('exposes one tool name for every generated sell-inventory route', () => {
    expect(harness.api.toolNames.size).toBe(36);
    expect([...harness.api.toolNames].sort(byName)).toEqual(
      inventoryRoutes.map((route) => route.toolName).sort(byName),
    );
  });

  test('registers every tool from the generated catalog', () => {
    const registered: string[] = [];
    const server = {
      registerTool(name: string) {
        registered.push(name);
      },
    } as unknown as McpServer;

    harness.api.register(server);

    expect(registered.sort(byName)).toEqual(
      inventoryRoutes.map((route) => route.toolName).sort(byName),
    );
  });

  test('registers all 359 tools exactly once with the generic catalog', () => {
    const registered: string[] = [];
    const server = {
      registerTool(name: string) {
        registered.push(name);
      },
    } as unknown as McpServer;

    harness.api.register(server);
    registerEbayRoutes(server, harness.client, harness.api.toolNames);

    expect(registered.length).toBe(ebayRoutes.length);
    expect(new Set(registered).size).toBe(ebayRoutes.length);
  });

  test('builds a GET call with an encoded SKU', async () => {
    const reply = await harness.api.getInventoryItem({ sku: 'ABC 123/4' });
    const [call] = harness.calls;

    expect(reply).toEqual({ ok: true });
    expect(call.method).toBe('GET');
    expect(call.path).toBe('/sell/inventory/v1/inventory_item/ABC%20123%2F4');
    expect(call.document).toBeNull();
  });

  test('builds a PUT call with the JSON document', async () => {
    const document = { condition: 'NEW' };
    await harness.api.createOrReplaceInventoryItem({ sku: 'ABC-1', document });
    const [call] = harness.calls;

    expect(call.method).toBe('PUT');
    expect(call.path).toBe('/sell/inventory/v1/inventory_item/ABC-1');
    expect(call.contentType).toBe('application/json');
    expect(call.document).toBe(document);
  });
});
