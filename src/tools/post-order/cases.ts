import type { McpServer } from '@modelcontextprotocol/server';
import { enum as choice, int, looseObject, object, string } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';
import { POST_ORDER_API_PATH } from './api-path.js';

const CASE_ID_DESCRIPTION = 'The id of the case.';

export function registerPostOrderCaseTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/Devzone/post-order/post-order_v2_casemanagement-caseid_appeal__post.html */
  server.registerTool(
    'ebay_appeal_case_decision',
    {
      description:
        'Appeals a decision eBay made on a case. It is sent to eBay and cannot be taken back; ask the seller first. Uses the Post-Order call appealCaseDecision.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        caseId: string().min(1).describe(CASE_ID_DESCRIPTION),
        comments: looseObject({})
          .optional()
          .describe(
            'Why the decision is appealed, as eBay Text, for example {"content":"The item arrived."}.',
          ),
      }),
    },
    async function appealCaseDecision({ caseId, comments }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${POST_ORDER_API_PATH}/casemanagement/${encodeURIComponent(caseId)}/appeal`,
        tokenKind: 'user',
        tokenPrefix: 'IAF',
        document: { comments },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/Devzone/post-order/post-order_v2_casemanagement-caseid__get.html */
  server.registerTool(
    'ebay_get_case',
    {
      description:
        'Gets one case with its history, refund, appeal and tracking details. Uses the Post-Order call getCase.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        caseId: string().min(1).describe(CASE_ID_DESCRIPTION),
      }),
    },
    async function getCase({ caseId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${POST_ORDER_API_PATH}/casemanagement/${encodeURIComponent(caseId)}`,
        tokenKind: 'user',
        tokenPrefix: 'IAF',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/Devzone/post-order/post-order_v2_casemanagement_search__get.html */
  server.registerTool(
    'ebay_search_cases',
    {
      description:
        'Searches returns and item-not-received inquiries that were escalated to eBay cases. Uses the Post-Order call searchCases.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        orderId: string().optional().describe('Only cases on this order.'),
        itemId: string().optional().describe('Only cases on this listing.'),
        transactionId: string()
          .optional()
          .describe('Only this line item. Needs itemId too.'),
        returnId: string()
          .optional()
          .describe('Only the case opened from this return.'),
        caseStatusFilter: choice([
          'WAITING_DELIVERY',
          'WAITING_CS',
          'OPEN',
          'ON_HOLD',
          'REFUND_AGREED_BUT_FAILED',
          'CLOSED',
          'CS_CLOSED',
          'OTHER',
        ])
          .optional()
          .describe('Only cases in this state.'),
        caseCreationDateRangeFrom: string()
          .optional()
          .describe('Created at or after this ISO 8601 date and time.'),
        caseCreationDateRangeTo: string()
          .optional()
          .describe('Created at or before this ISO 8601 date and time.'),
        sort: choice(['Ascending', 'Descending'])
          .optional()
          .describe('The order by date. eBay uses Descending when left out.'),
        limit: int()
          .min(1)
          .max(200)
          .optional()
          .describe('Results per page, up to 200. eBay uses 25 when left out.'),
        offset: int().min(0).optional().describe('How many results to skip.'),
      }),
    },
    async function searchCases({
      orderId,
      itemId,
      transactionId,
      returnId,
      caseStatusFilter,
      caseCreationDateRangeFrom,
      caseCreationDateRangeTo,
      sort,
      limit,
      offset,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${POST_ORDER_API_PATH}/casemanagement/search`,
        tokenKind: 'user',
        tokenPrefix: 'IAF',
        query: {
          order_id: orderId,
          item_id: itemId,
          transaction_id: transactionId,
          return_id: returnId,
          case_status_filter: caseStatusFilter,
          case_creation_date_range_from: caseCreationDateRangeFrom,
          case_creation_date_range_to: caseCreationDateRangeTo,
          sort,
          limit,
          offset,
        },
      });
      return createToolReply(ebayReply);
    },
  );
}
