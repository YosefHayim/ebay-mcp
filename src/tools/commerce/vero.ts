import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string, int } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';

const VERO_API_PATH = '/commerce/vero/v2';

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
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/vero/static/overview.html */
  server.registerTool(
    'ebay_get_vero_reason_codes',
    {
      description:
        'Lists the VeRO reason codes, the kinds of infringement a report can claim, for ebay_report_vero_violations. Only for members of the Verified Rights Owner (VeRO) Program.',
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function getVeroReasonCodes() {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${VERO_API_PATH}/vero_reason_code`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );
}

function registerVeroReportTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/commerce/vero/static/overview.html */
  server.registerTool(
    'ebay_report_vero_violations',
    {
      description:
        'Reports listings to eBay for infringing your copyright, trademark or other intellectual property. eBay can remove the listings and tells their sellers, so confirm every item with the user first. Only for members of the Verified Rights Owner (VeRO) Program.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        reportVeroViolationRequest: looseObject({}).describe(
          'eBay ReportVeroViolationRequest: reportType, reporterId, rightsOwnerId, contactEmail, and reportViolations, a list with itemId, brand, veroReasonCodeId (from ebay_get_vero_reason_codes), infringementDescription and messageToSeller for each listing.',
        ),
      }),
    },
    async function reportVeroViolations({ reportVeroViolationRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${VERO_API_PATH}/report_vero_violations`,
        tokenKind: 'user',
        document: reportVeroViolationRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/vero/static/overview.html */
  server.registerTool(
    'ebay_get_vero_report',
    {
      description:
        'Returns the status of one infringement report you sent to eBay. Listing reports sent from January 30, 2027 show their status only in the VeRO Portal. Only for members of the Verified Rights Owner (VeRO) Program.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        includeReportDetails: string()
          .optional()
          .describe(
            'Set it to true to also get reportedDetails, the status of each reported item.',
          ),
        veroReportId: string()
          .min(1)
          .describe('The report ID returned by ebay_report_vero_violations.'),
      }),
    },
    async function getVeroReport({ includeReportDetails, veroReportId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${VERO_API_PATH}/vero_report/${encodeURIComponent(veroReportId)}`,
        tokenKind: 'user',
        query: { include_report_details: includeReportDetails },
      });
      return createToolReply(ebayReply);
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
        limit: int()
          .min(1)
          .optional()
          .describe(
            'The maximum number of entries that can be returned on each page of the paginated response.',
          ),
        offset: int()
          .min(0)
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
        query: { filter, item_id: itemId, limit, offset },
      });
      return createToolReply(ebayReply);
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
