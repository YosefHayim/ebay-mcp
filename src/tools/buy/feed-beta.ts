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
            'This query parameter specifies the type of feed file to return.',
          ),
        categoryId: string()
          .min(1)
          .describe(
            'This query parameter specifies the eBay top-level category ID of the items to be returned in the feed file.',
          ),
        date: string()
          .optional()
          .describe(
            'This query parameter specifies the date of the daily Item feed file ( feed_scope = NEWLY_LISTED ) you want to retrieve.',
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
            'This query parameter specifies the type of file to return.',
          ),
        categoryId: string()
          .min(1)
          .describe(
            'This query parameter specifies eBay top-level category ID of the items to be returned in the feed file.',
          ),
        date: string()
          .optional()
          .describe(
            'This query parameter specifies the date of the daily Item Group feed file ( feed_scope = NEWLY_LISTED ) you want.',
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
            'This query parameter specifies the eBay top-level category ID of the items to be returned in the feed file.',
          ),
        snapshotDate: string()
          .min(1)
          .describe(
            'This query parameter specifies the date and hour of the snapshot feed file you want to retrieve.',
          ),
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
            'This query parameter specifies the eBay top-level category ID of the items to be returned in the feed file.',
          ),
        date: string()
          .min(1)
          .describe(
            'This query parameter specifies the date of the feed you want returned.',
          ),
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
