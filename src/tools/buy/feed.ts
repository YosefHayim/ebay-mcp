import type { McpServer } from '@modelcontextprotocol/server';
import { object, string, int } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createSavedFileReply, createToolReply } from '../tool-reply.js';
import { BUY_ITEM_FEED_SCOPE } from '../../ebay/sign-in/oauth-scopes.js';
import { createFeedDownloadHeaders, feedByteRange } from './feed-byte-range.js';

const FEED_API_PATH = '/buy/feed/v1';

export function registerBuyFeedTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/buy/feed/v1/resources/access/methods/getAccess */
  server.registerTool(
    'ebay_get_access',
    {
      description:
        "Returns your app's access rules for bulk item data files, such as which feed types it may download.",
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function getAccess() {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FEED_API_PATH}/access`,
        tokenKind: 'application',
        applicationScope: BUY_ITEM_FEED_SCOPE,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/feed/v1/resources/feed_type/methods/getFeedType */
  server.registerTool(
    'ebay_get_feed_type',
    {
      description: 'Returns the details of one type of bulk item data file.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        feedTypeId: string()
          .min(1)
          .describe('The feed type ID, from ebay_get_feed_types.'),
      }),
    },
    async function getFeedType({ feedTypeId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FEED_API_PATH}/feed_type/${encodeURIComponent(feedTypeId)}`,
        tokenKind: 'application',
        applicationScope: BUY_ITEM_FEED_SCOPE,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/feed/v1/resources/feed_type/methods/getFeedTypes */
  server.registerTool(
    'ebay_get_feed_types',
    {
      description:
        'Lists the types of bulk item data files that can be downloaded.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        continuationToken: string()
          .optional()
          .describe(
            'The server returns this token to the web client when the responses received require multiple pages to display.',
          ),
        feedScope: string()
          .optional()
          .describe(
            'How often the file is published: HOURLY, DAILY or WEEKLY.',
          ),
        limit: int()
          .min(1)
          .optional()
          .describe(
            'Specifies the number of records to show in the current response.',
          ),
        marketplaceIds: string()
          .optional()
          .describe('Return only feed types of these marketplaces.'),
      }),
    },
    async function getFeedTypes({
      continuationToken,
      feedScope,
      limit,
      marketplaceIds,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FEED_API_PATH}/feed_type`,
        tokenKind: 'application',
        applicationScope: BUY_ITEM_FEED_SCOPE,
        query: {
          continuation_token: continuationToken,
          feed_scope: feedScope,
          limit,
          marketplace_ids: marketplaceIds,
        },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/feed/v1/resources/file/methods/downloadFile */
  server.registerTool(
    'ebay_download_file',
    {
      description:
        'Buy Feed API (bulk item data files, not single listings): downloads a feed file, or one chunk of it, into EBAY_DOWNLOAD_FOLDER and returns the saved file path. Pass range for files over 200 MiB, which the server will not read whole.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
      },
      inputSchema: object({
        fileId: string()
          .min(1)
          .describe('The feed file ID, from ebay_get_files.'),
        range: feedByteRange.optional(),
      }),
    },
    async function downloadFile({ fileId, range }) {
      const savedFilePath = await client.downloadFile(
        {
          method: 'GET',
          path: `${FEED_API_PATH}/file/${encodeURIComponent(fileId)}/download`,
          tokenKind: 'application',
          applicationScope: BUY_ITEM_FEED_SCOPE,
          extraHeaders: createFeedDownloadHeaders(
            range,
            'application/octet-stream,application/json',
          ),
        },
        `feed-file-${fileId}.gz`,
      );
      return createSavedFileReply(savedFilePath);
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/feed/v1/resources/file/methods/getFile */
  server.registerTool(
    'ebay_get_file',
    {
      description:
        'Returns the details of one bulk item data file, without downloading it.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        fileId: string()
          .min(1)
          .describe('The feed file ID, from ebay_get_files.'),
      }),
    },
    async function getFile({ fileId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FEED_API_PATH}/file/${encodeURIComponent(fileId)}`,
        tokenKind: 'application',
        applicationScope: BUY_ITEM_FEED_SCOPE,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/feed/v1/resources/file/methods/getFiles */
  server.registerTool(
    'ebay_get_files',
    {
      description:
        'Lists the bulk item data files available to download with ebay_download_file.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        categoryIds: string()
          .optional()
          .describe('Top level eBay category IDs to list files for.'),
        continuationToken: string()
          .optional()
          .describe(
            'The server returns this token to the web client when the responses received require multiple pages to display.',
          ),
        feedScope: string()
          .optional()
          .describe(
            'How often the file is published: HOURLY, DAILY or WEEKLY.',
          ),
        feedTypeId: string()
          .min(1)
          .describe(
            'The feed type to list files of, from ebay_get_feed_types.',
          ),
        limit: int()
          .min(1)
          .optional()
          .describe('Indicates the number of records to show in the response.'),
        lookBack: string()
          .optional()
          .describe(
            'This filter controls how far back from the current time to limit the returned feed files and is specified in minutes.',
          ),
      }),
    },
    async function getFiles({
      categoryIds,
      continuationToken,
      feedScope,
      feedTypeId,
      limit,
      lookBack,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FEED_API_PATH}/file`,
        tokenKind: 'application',
        applicationScope: BUY_ITEM_FEED_SCOPE,
        query: {
          category_ids: categoryIds,
          continuation_token: continuationToken,
          feed_scope: feedScope,
          feed_type_id: feedTypeId,
          limit,
          look_back: lookBack,
        },
      });
      return createToolReply(ebayReply);
    },
  );
}
