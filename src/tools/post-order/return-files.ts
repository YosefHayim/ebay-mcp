import type { McpServer } from '@modelcontextprotocol/server';
import { enum as choice, object, string } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';
import { POST_ORDER_API_PATH } from './api-path.js';

const RETURN_ID_DESCRIPTION = 'The id of the return.';

export function registerPostOrderReturnFileTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/Devzone/post-order/post-order_v2_return-returnid_file_upload__post.html */
  server.registerTool(
    'ebay_upload_return_file',
    {
      description:
        'Attaches a picture or label file to a return. The other party can see it; ask the seller first. Uses the Post-Order call uploadReturnFile.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        returnId: string().min(1).describe(RETURN_ID_DESCRIPTION),
        data: string()
          .min(1)
          .describe(
            'The file content as base64. BMP, GIF, JPEG or PNG, or PDF for a shipping label.',
          ),
        filePurpose: choice([
          'ITEM_RELATED',
          'LABEL_RELATED',
          'REFUND_RELATED',
        ]).describe('What the file shows: the item, a label or a refund.'),
        fileName: string().optional().describe('A name for the file.'),
      }),
    },
    async function uploadReturnFile({ returnId, ...file }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${POST_ORDER_API_PATH}/return/${encodeURIComponent(returnId)}/file/upload`,
        tokenKind: 'user',
        tokenPrefix: 'IAF',
        document: file,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/Devzone/post-order/post-order_v2_return-returnid_files__get.html */
  server.registerTool(
    'ebay_get_return_files',
    {
      description:
        'Gets the files attached to a return. Uses the Post-Order call getReturnFiles.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        returnId: string().min(1).describe(RETURN_ID_DESCRIPTION),
      }),
    },
    async function getReturnFiles({ returnId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${POST_ORDER_API_PATH}/return/${encodeURIComponent(returnId)}/files`,
        tokenKind: 'user',
        tokenPrefix: 'IAF',
      });
      return createToolReply(ebayReply);
    },
  );
}
