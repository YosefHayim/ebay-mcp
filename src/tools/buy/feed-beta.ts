import type { McpServer } from '@modelcontextprotocol/server';
import { object, string } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { BUY_ITEM_FEED_SCOPE } from '../../ebay/oauth-scopes.js';
import { createFeedDownloadHeaders, feedByteRange } from './feed-byte-range.js';

const FEED_BETA_API_PATH = '/buy/feed/v1_beta';

export function registerBuyFeedBetaTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/buy/feed/v1_beta/resources/item/methods/getItemFeed */
  server.registerTool(
    'ebay_get_item_feed',
    {
      description:
        'Downloads one chunk of an Item feed file (TSV gzip) into EBAY_DOWNLOAD_FOLDER and returns the saved file path.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
      },
      inputSchema: object({
        feedScope: string()
          .min(1)
          .describe(
            'Which kind of feed file to get, such as NEWLY_LISTED for a daily file of new listings.',
          ),
        categoryId: string()
          .min(1)
          .describe(
            'The top level eBay category ID whose items the file holds.',
          ),
        date: string()
          .optional()
          .describe(
            'The day of the daily file. Used with feedScope NEWLY_LISTED.',
          ),
        range: feedByteRange,
      }),
    },
    async function getItemFeed({ feedScope, categoryId, date, range }) {
      const savedFilePath = await client.downloadFile(
        {
          method: 'GET',
          path: `${FEED_BETA_API_PATH}/item`,
          tokenKind: 'application',
          applicationScope: BUY_ITEM_FEED_SCOPE,
          query: { feed_scope: feedScope, category_id: categoryId, date },
          extraHeaders: createFeedDownloadHeaders(
            range,
            'application/json,text/tab-separated-values',
          ),
        },
        `item-feed-${categoryId}.tsv.gz`,
      );
      return { content: [{ type: 'text', text: savedFilePath }] };
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/feed/v1_beta/resources/item_group/methods/getItemGroupFeed */
  server.registerTool(
    'ebay_get_item_group_feed',
    {
      description:
        'Downloads one chunk of an Item Group feed file (TSV gzip) into EBAY_DOWNLOAD_FOLDER and returns the saved file path.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
      },
      inputSchema: object({
        feedScope: string()
          .min(1)
          .describe(
            'Which kind of item group file to get, such as NEWLY_LISTED for a daily file.',
          ),
        categoryId: string()
          .min(1)
          .describe(
            'The top level eBay category ID whose item groups the file holds.',
          ),
        date: string()
          .optional()
          .describe(
            'The day of the daily file. Used with feedScope NEWLY_LISTED.',
          ),
        range: feedByteRange.optional(),
      }),
    },
    async function getItemGroupFeed({ feedScope, categoryId, date, range }) {
      const savedFilePath = await client.downloadFile(
        {
          method: 'GET',
          path: `${FEED_BETA_API_PATH}/item_group`,
          tokenKind: 'application',
          applicationScope: BUY_ITEM_FEED_SCOPE,
          query: { feed_scope: feedScope, category_id: categoryId, date },
          extraHeaders: createFeedDownloadHeaders(
            range,
            'application/json,text/tab-separated-values',
          ),
        },
        `item-group-feed-${categoryId}.tsv.gz`,
      );
      return { content: [{ type: 'text', text: savedFilePath }] };
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/feed/v1_beta/resources/item_snapshot/methods/getItemSnapshotFeed */
  server.registerTool(
    'ebay_get_item_snapshot_feed',
    {
      description:
        'Downloads one chunk of an hourly Item Snapshot feed file (TSV gzip) into EBAY_DOWNLOAD_FOLDER and returns the saved file path.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
      },
      inputSchema: object({
        categoryId: string()
          .min(1)
          .describe(
            'The top level eBay category ID whose items the file holds.',
          ),
        snapshotDate: string()
          .min(1)
          .describe('The date and hour of the snapshot file to get.'),
        range: feedByteRange,
      }),
    },
    async function getItemSnapshotFeed({ categoryId, snapshotDate, range }) {
      const savedFilePath = await client.downloadFile(
        {
          method: 'GET',
          path: `${FEED_BETA_API_PATH}/item_snapshot`,
          tokenKind: 'application',
          applicationScope: BUY_ITEM_FEED_SCOPE,
          query: { category_id: categoryId, snapshot_date: snapshotDate },
          extraHeaders: createFeedDownloadHeaders(
            range,
            'application/json,text/tab-separated-values',
          ),
        },
        `item-snapshot-feed-${categoryId}.tsv.gz`,
      );
      return { content: [{ type: 'text', text: savedFilePath }] };
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/feed/v1_beta/resources/item_priority/methods/getItemPriorityFeed */
  server.registerTool(
    'ebay_get_item_priority_feed',
    {
      description:
        'Downloads one chunk of an Item Priority feed file (TSV gzip) into EBAY_DOWNLOAD_FOLDER and returns the saved file path.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
      },
      inputSchema: object({
        categoryId: string()
          .min(1)
          .describe(
            'The top level eBay category ID whose items the file holds.',
          ),
        date: string().min(1).describe('The day of the feed file to get.'),
        range: feedByteRange,
      }),
    },
    async function getItemPriorityFeed({ categoryId, date, range }) {
      const savedFilePath = await client.downloadFile(
        {
          method: 'GET',
          path: `${FEED_BETA_API_PATH}/item_priority`,
          tokenKind: 'application',
          applicationScope: BUY_ITEM_FEED_SCOPE,
          query: { category_id: categoryId, date },
          extraHeaders: createFeedDownloadHeaders(
            range,
            'application/json,text/tab-separated-values',
          ),
        },
        `item-priority-feed-${categoryId}.tsv.gz`,
      );
      return { content: [{ type: 'text', text: savedFilePath }] };
    },
  );
}
