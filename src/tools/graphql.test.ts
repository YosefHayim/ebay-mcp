import { describe, afterEach, expect, test, vi } from 'vitest';
import {
  connectToEbayServer,
  stubEbayFetch,
} from '../testing/mcp-connection.js';

describe('eBay MCP server', function describeEbayMcpServer() {
  afterEach(function restoreStubsAfterServerTest() {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  test('runs a GraphQL read with its variables and returns the data and errors', async function runsGraphqlRead() {
    const calls = stubEbayFetch({
      data: { orders: null },
      errors: [{ message: 'Insufficient permissions' }],
    });
    const connection = await connectToEbayServer();
    const graphqlRead = {
      query: 'query Orders($input: OrdersInput) { orders(input: $input) }',
      variables: { input: { pageSize: 5 } },
    };

    const reply = await connection.sendMcpRequest('tools/call', {
      name: 'ebay_run_graphql_query',
      arguments: graphqlRead,
    });

    const [, graphqlCall] = calls;
    expect(graphqlCall?.url).toBe(
      'https://graphqlapi.sandbox.ebay.com/graphql',
    );
    expect(await graphqlCall?.json()).toEqual(graphqlRead);

    const replyText = JSON.stringify(reply);
    expect(replyText).toContain('orders');
    expect(replyText).toContain('Insufficient permissions');
  });

  test('searches the GraphQL schema with the seller question', async function searchesGraphqlSchema() {
    const calls = stubEbayFetch({ results: [] });
    const connection = await connectToEbayServer();

    await connection.sendMcpRequest('tools/call', {
      name: 'ebay_search_graphql_schema',
      arguments: { prompt: 'open returns', operationType: 'Query' },
    });

    const [tokenCall, searchCall] = calls;
    const tokenFields = new URLSearchParams(await tokenCall?.text());
    expect(tokenFields.get('grant_type')).toBe('client_credentials');

    const searchUrl = new URL(searchCall?.url ?? '');
    expect(searchUrl.pathname).toBe('/developer/mcp/v1/gqlmcp/search');
    expect(Object.fromEntries(searchUrl.searchParams)).toEqual({
      prompt: 'open returns',
      operationType: 'Query',
    });
  });

  test('refuses text that is not GraphQL before calling eBay', async function refusesNonGraphqlText() {
    const calls = stubEbayFetch({});
    const connection = await connectToEbayServer();

    const reply = await connection.sendMcpRequest('tools/call', {
      name: 'ebay_run_graphql_query',
      arguments: { query: 'show me my returns' },
    });

    expect(reply).toMatchObject({ result: { isError: true } });
    expect(calls).toEqual([]);
  });

  test.each([
    ['a change', 'mutation { endListing(input: {}) { __typename } }'],
    [
      'a change behind a comment that says query',
      '# query\nmutation { endListing(input: {}) { __typename } }',
    ],
    [
      'a change after a read',
      'query Read { user { __typename } } mutation End { endListing(input: {}) { __typename } }',
    ],
    ['a subscription', 'subscription { listingEnded { __typename } }'],
  ])('refuses %s in the GraphQL read tool before calling eBay', async function refusesGraphqlWriteInReadTool(_caseName, query) {
    const calls = stubEbayFetch({});
    const connection = await connectToEbayServer();

    const reply = await connection.sendMcpRequest('tools/call', {
      name: 'ebay_run_graphql_query',
      arguments: { query },
    });

    expect(JSON.stringify(reply)).toContain('This tool only reads');
    expect(calls).toEqual([]);
  });
});
