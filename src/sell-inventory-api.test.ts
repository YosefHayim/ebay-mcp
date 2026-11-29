import type { McpServer } from '@modelcontextprotocol/server';
import { describe, expect, test } from 'vitest';

import type { EbayCall, EbayClient } from './ebay-client.js';
import { EbayClient as Client } from './ebay-client.js';
import { ebayRoutes } from './ebay-routes.js';
import type { EbayCredentials } from './environment.js';
import { registerEbayRoutes } from './server.js';
import { SellInventoryApi } from './sell-inventory-api.js';

const inventoryRoutes = ebayRoutes.filter((route) => route.path.startsWith('/sell/inventory/v1/'));

function byName(left: string, right: string): number {
  return left.localeCompare(right);
}

describe('SellInventoryApi', () => {
  test('the client owns one inventory API object', () => {
    const credentials = {} as EbayCredentials;
    const client = new Client(credentials);

    expect(client.inventory).toBeInstanceOf(SellInventoryApi);
  });

  test('exposes one tool name for every generated sell-inventory route', () => {
    const credentials = {} as EbayCredentials;
    const client = new Client(credentials);

    expect(client.inventory.toolNames.size).toBe(36);
    expect([...client.inventory.toolNames].sort(byName)).toEqual(
      inventoryRoutes.map((route) => route.toolName).sort(byName),
    );
  });

  test('registers every tool from the generated catalog', () => {
    const credentials = {} as EbayCredentials;
    const client = new Client(credentials);
    const registered: string[] = [];
    const server = {
      registerTool(name: string) {
        registered.push(name);
      },
    } as unknown as McpServer;

    client.inventory.register(server);

    expect(registered.sort(byName)).toEqual(
      inventoryRoutes.map((route) => route.toolName).sort(byName),
    );
  });

  test('registers all 359 tools exactly once with the generic catalog', () => {
    const credentials = {} as EbayCredentials;
    const client = new Client(credentials);
    const registered: string[] = [];
    const server = {
      registerTool(name: string) {
        registered.push(name);
      },
    } as unknown as McpServer;

    client.inventory.register(server);
    registerEbayRoutes(server, client, client.inventory.toolNames);

    expect(registered.length).toBe(ebayRoutes.length);
    expect(new Set(registered).size).toBe(ebayRoutes.length);
  });

  test('builds a GET call with an encoded SKU', async () => {
    const calls: EbayCall[] = [];
    const client = {
      sendJson(sentCall: EbayCall) {
        calls.push(sentCall);
        return Promise.resolve({ ok: true });
      },
    } as unknown as EbayClient;
    const api = new SellInventoryApi(client);

    const reply = await api.getInventoryItem({ sku: 'ABC 123/4' });
    const [call] = calls;

    expect(reply).toEqual({ ok: true });
    expect(call.method).toBe('GET');
    expect(call.path).toBe('/sell/inventory/v1/inventory_item/ABC%20123%2F4');
    expect(call.document).toBeNull();
  });

  test('builds a PUT call with the JSON document', async () => {
    const calls: EbayCall[] = [];
    const client = {
      sendJson(sentCall: EbayCall) {
        calls.push(sentCall);
        return Promise.resolve({ ok: true });
      },
    } as unknown as EbayClient;
    const api = new SellInventoryApi(client);
    const document = { condition: 'NEW' };

    await api.createOrReplaceInventoryItem({ sku: 'ABC-1', document });
    const [call] = calls;

    expect(call.method).toBe('PUT');
    expect(call.path).toBe('/sell/inventory/v1/inventory_item/ABC-1');
    expect(call.document).toBe(document);
  });
});
