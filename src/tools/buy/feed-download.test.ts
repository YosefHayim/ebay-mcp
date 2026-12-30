import path from 'node:path';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { describe, afterEach, expect, test, vi } from 'vitest';
import {
  connectToEbayServer,
  stubEbayFetch,
} from '../../testing/mcp-connection.js';

describe('eBay MCP server', function describeEbayMcpServer() {
  afterEach(function restoreStubsAfterServerTest() {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  test('downloads one item feed chunk with the Range and Accept headers', async function downloadsFeedChunkWithRangeHeaders() {
    const downloadFolder = await mkdtemp(path.join(tmpdir(), 'ebay-feed-'));
    vi.stubEnv('EBAY_DOWNLOAD_FOLDER', downloadFolder);
    const calls = stubEbayFetch('feed rows');
    const connection = await connectToEbayServer();

    const callReply = await connection.sendMcpRequest('tools/call', {
      name: 'ebay_get_item_feed',
      arguments: {
        feedScope: 'NEWLY_LISTED',
        categoryId: '267',
        range: 'bytes=0-10485759',
      },
    });

    const [, feedCall] = calls;
    expect(feedCall?.url).toBe(
      'https://api.sandbox.ebay.com/buy/feed/v1_beta/item?feed_scope=NEWLY_LISTED&category_id=267',
    );
    expect(feedCall?.headers.get('Range')).toBe('bytes=0-10485759');
    expect(feedCall?.headers.get('Accept')).toBe(
      'application/json,text/tab-separated-values',
    );
    expect(JSON.stringify(callReply)).toContain('item-feed-267.tsv.gz');
    await rm(downloadFolder, { recursive: true, force: true });
  });

  test('refuses a feed range over 100 MB before calling eBay', async function refusesOversizedFeedRange() {
    const calls = stubEbayFetch({});
    const connection = await connectToEbayServer();

    const callReply = await connection.sendMcpRequest('tools/call', {
      name: 'ebay_get_item_feed',
      arguments: {
        feedScope: 'NEWLY_LISTED',
        categoryId: '267',
        range: 'bytes=0-104857600',
      },
    });

    expect(callReply).toMatchObject({ result: { isError: true } });
    expect(calls).toHaveLength(0);
  });
});
