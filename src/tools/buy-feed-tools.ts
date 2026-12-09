import type { McpServer } from '@modelcontextprotocol/server';
import { object, string } from 'zod';

import type { EbayClient } from '../ebay/ebay-client.js';
import { BUY_ITEM_FEED_SCOPE } from '../ebay/oauth-scopes.js';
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
        'Buy Feed API (bulk item data files, not single listings): The getAccess method retrieves the access rules specific to the application; for example, the feed types to which the application has permissions.',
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/feed/v1/resources/feed_type/methods/getFeedType */
  server.registerTool(
    'ebay_get_feed_type',
    {
      description:
        'Buy Feed API (bulk item data files, not single listings): Use the getFeedType method to obtain the details about a particular feed type to determine its applicability to your needs.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        feedTypeId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier for the feed type to be used as a search filter.',
          ),
      }),
    },
    async function getFeedType({ feedTypeId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FEED_API_PATH}/feed_type/${encodeURIComponent(feedTypeId)}`,
        tokenKind: 'application',
        applicationScope: BUY_ITEM_FEED_SCOPE,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/feed/v1/resources/feed_type/methods/getFeedTypes */
  server.registerTool(
    'ebay_get_feed_types',
    {
      description:
        'Buy Feed API (bulk item data files, not single listings): Use the getFeedTypes method to obtain the details about one or more feed types that are available to be downloaded.',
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
            'This query parameter specifies the frequency with which the feed file is made available ( HOURLY , DAILY , WEEKLY ).',
          ),
        limit: string()
          .optional()
          .describe(
            'Specifies the number of records to show in the current response.',
          ),
        marketplaceIds: string()
          .optional()
          .describe(
            'Use this query parameter to limit marketplaces you want to see in the result set.',
          ),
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
          .describe(
            'This path parameter specifies the unique identifier of the feed file that you wish to download.',
          ),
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
      return { content: [{ type: 'text', text: savedFilePath }] };
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/feed/v1/resources/file/methods/getFile */
  server.registerTool(
    'ebay_get_file',
    {
      description:
        "Buy Feed API (bulk item data files, not single listings): Use the getFile method to fetch the details of a feed file available to download, as specified by the file's file_id .",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        fileId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the feed file that you wish to retrieve.',
          ),
      }),
    },
    async function getFile({ fileId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FEED_API_PATH}/file/${encodeURIComponent(fileId)}`,
        tokenKind: 'application',
        applicationScope: BUY_ITEM_FEED_SCOPE,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/feed/v1/resources/file/methods/getFiles */
  server.registerTool(
    'ebay_get_files',
    {
      description:
        'Buy Feed API (bulk item data files, not single listings): The getFiles method provides a list of the feed files available for download.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        categoryIds: string()
          .optional()
          .describe(
            'This query parameter is used to specify one or more eBay L1 category IDs.',
          ),
        continuationToken: string()
          .optional()
          .describe(
            'The server returns this token to the web client when the responses received require multiple pages to display.',
          ),
        feedScope: string()
          .optional()
          .describe(
            'This query parameter specifies the frequency with which the feed file is made available ( HOURLY , DAILY , WEEKLY ).',
          ),
        feedTypeId: string()
          .min(1)
          .describe(
            'This query parameter specifies the unique identifier for the feed type to be used as a search filter.',
          ),
        limit: string()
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}
