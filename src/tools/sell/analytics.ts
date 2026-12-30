import type { McpServer } from '@modelcontextprotocol/server';
import { object, string } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';

const ANALYTICS_API_PATH = '/sell/analytics/v1';

function registerCustomerServiceMetricTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/analytics/resources/customer_service_metric/methods/getCustomerServiceMetric */
  server.registerTool(
    'ebay_get_customer_service_metric',
    {
      description:
        "Use this method to retrieve a seller's performance and rating for the customer service metric.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        customerServiceMetricType: string()
          .min(1)
          .describe('ITEM_NOT_AS_DESCRIBED or ITEM_NOT_RECEIVED.'),
        evaluationMarketplaceId: string()
          .min(1)
          .describe(
            'The marketplace to evaluate, such as EBAY_US. Only some marketplaces are supported.',
          ),
        evaluationType: string()
          .min(1)
          .describe(
            'CURRENT (the monthly evaluation on the 20th) or PROJECTED (a daily projection of the next one).',
          ),
      }),
    },
    async function getCustomerServiceMetric({
      customerServiceMetricType,
      evaluationMarketplaceId,
      evaluationType,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ANALYTICS_API_PATH}/customer_service_metric/${encodeURIComponent(customerServiceMetricType)}/${encodeURIComponent(evaluationType)}`,
        tokenKind: 'user',
        query: { evaluation_marketplace_id: evaluationMarketplaceId },
      });
      return createToolReply(ebayReply);
    },
  );
}

function registerSellerStandardsProfileTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/analytics/resources/seller_standards_profile/methods/findSellerStandardsProfiles */
  server.registerTool(
    'ebay_find_seller_standards_profiles',
    {
      description:
        "Lists all the seller's standards profiles: level (top rated, above or below standard) and metrics per program and cycle.",
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function findSellerStandardsProfiles() {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ANALYTICS_API_PATH}/seller_standards_profile`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/analytics/resources/seller_standards_profile/methods/getSellerStandardsProfile */
  server.registerTool(
    'ebay_get_seller_standards_profile',
    {
      description:
        "Returns the seller's standards level and metrics for one program and cycle.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        cycle: string()
          .min(1)
          .describe(
            'CURRENT (last official evaluation) or PROJECTED (as of now).',
          ),
        program: string()
          .min(1)
          .describe('PROGRAM_US, PROGRAM_UK, PROGRAM_DE or PROGRAM_GLOBAL.'),
      }),
    },
    async function getSellerStandardsProfile({ cycle, program }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ANALYTICS_API_PATH}/seller_standards_profile/${encodeURIComponent(program)}/${encodeURIComponent(cycle)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );
}

function registerTrafficReportTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/analytics/resources/traffic_report/methods/getTrafficReport */
  server.registerTool(
    'ebay_get_traffic_report',
    {
      description:
        "Returns a traffic report for the seller's listings, such as impressions, views and sales conversion, by day or by listing.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        dimension: string()
          .optional()
          .describe(
            'DAY or LISTING. LISTING without listing_ids in filter returns at most 200 listings.',
          ),
        filter: string()
          .optional()
          .describe(
            'date_range is required, up to 90 days; marketplace_ids (one) is required for DAY; listing_ids takes up to 200, such as listing_ids:{<ID>|<ID>}. Example: marketplace_ids:{EBAY_US},date_range:[20170601..20170828]',
          ),
        metric: string()
          .optional()
          .describe(
            'Comma-separated, such as CLICK_THROUGH_RATE, LISTING_IMPRESSION_TOTAL, LISTING_VIEWS_TOTAL, SALES_CONVERSION_RATE, TOTAL_IMPRESSION_TOTAL, TRANSACTION.',
          ),
        sort: string()
          .optional()
          .describe(
            'One metric that is also in metric; a leading minus sorts descending, such as -CLICK_THROUGH_RATE. Not SALES_CONVERSION_RATE; TRANSACTION only descending.',
          ),
      }),
    },
    async function getTrafficReport({ dimension, filter, metric, sort }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ANALYTICS_API_PATH}/traffic_report`,
        tokenKind: 'user',
        query: { dimension, filter, metric, sort },
      });
      return createToolReply(ebayReply);
    },
  );
}

export function registerSellAnalyticsTools(
  server: McpServer,
  client: EbayClient,
): void {
  registerCustomerServiceMetricTools(server, client);
  registerSellerStandardsProfileTools(server, client);
  registerTrafficReportTools(server, client);
}
