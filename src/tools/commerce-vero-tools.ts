import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';

import type { EbayClient } from '../ebay/ebay-client.js';

const VERO_API_PATH = '/commerce/vero/v1';

function registerVeroReasonCodeTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/commerce/vero/static/overview.html */
  server.registerTool(
    'ebay_get_vero_reason_code',
    {
      description:
        'Returns one VeRO reason code, with its description and marketplace. Only for members of the Verified Rights Owner (VeRO) Program.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        veroReasonCodeId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the VeRO reason code that is to be retrieved.',
          ),
      }),
    },
    async function getVeroReasonCode({ veroReasonCodeId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${VERO_API_PATH}/vero_reason_code/${encodeURIComponent(veroReasonCodeId)}`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/vero/static/overview.html */
  server.registerTool(
    'ebay_get_vero_reason_codes',
    {
      description:
        'Lists the VeRO reason codes, the kinds of infringement a report can claim, for ebay_create_vero_report. Only for members of the Verified Rights Owner (VeRO) Program.',
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function getVeroReasonCodes() {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${VERO_API_PATH}/vero_reason_code`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerVeroReportTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/commerce/vero/static/overview.html */
  server.registerTool(
    'ebay_create_vero_report',
    {
      description:
        'Reports up to 150 listings to eBay for infringing your copyright, trademark or other intellectual property. Each needs an item ID and a VeRO reason code. Only for members of the Verified Rights Owner (VeRO) Program.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        veroReportItemsRequest: looseObject({})
          .optional()
          .describe('eBay VeroReportItemsRequest.'),
      }),
    },
    async function createVeroReport({ veroReportItemsRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${VERO_API_PATH}/vero_report`,
        tokenKind: 'user',
        document: veroReportItemsRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/vero/static/overview.html */
  server.registerTool(
    'ebay_get_vero_report',
    {
      description:
        'Returns the status of one infringement report you sent to eBay. Only for members of the Verified Rights Owner (VeRO) Program.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        includeItemDetails: string()
          .optional()
          .describe(
            'Include this query and set it to true if you want to retrieve the reportedItemDetails container in the response, which contains item-level status information.',
          ),
        veroReportId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the VeRO report being retrieved.',
          ),
      }),
    },
    async function getVeroReport({ includeItemDetails, veroReportId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${VERO_API_PATH}/vero_report/${encodeURIComponent(veroReportId)}`,
        tokenKind: 'user',
        query: { includeItemDetails },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerVeroReportItemsTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/commerce/vero/static/overview.html */
  server.registerTool(
    'ebay_get_vero_report_items',
    {
      description:
        'Lists the status of the items you reported, by default from the last two years, or filtered by item ID or date range. Only for members of the Verified Rights Owner (VeRO) Program.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: string()
          .optional()
          .describe(
            'This query parameter can be used to filter the result set by a date range.',
          ),
        itemId: string()
          .optional()
          .describe(
            'This query parameter specifies the unique identifier of an eBay listing.',
          ),
        limit: string()
          .optional()
          .describe(
            'The maximum number of entries that can be returned on each page of the paginated response.',
          ),
        offset: string()
          .optional()
          .describe(
            'The number of reports to skip in the result set before returning the first report in the paginated response.',
          ),
      }),
    },
    async function getVeroReportItems({ filter, itemId, limit, offset }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${VERO_API_PATH}/vero_report_items`,
        tokenKind: 'user',
        query: { filter, itemId, limit, offset },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

export function registerCommerceVeroTools(
  server: McpServer,
  client: EbayClient,
): void {
  registerVeroReasonCodeTools(server, client);
  registerVeroReportTools(server, client);
  registerVeroReportItemsTools(server, client);
}
