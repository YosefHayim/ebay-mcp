import type { McpServer } from '@modelcontextprotocol/server';
import { object, string } from 'zod';

import type { EbayClient } from '../ebay/ebay-client.js';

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
          .describe(
            'Use this path parameter to specify the type of customer service metrics and benchmark data you want returned for the seller.',
          ),
        evaluationMarketplaceId: string().describe(
          'Use this query parameter to specify the Marketplace ID to evaluate for the customer service metrics and benchmark data.',
        ),
        evaluationType: string()
          .min(1)
          .describe(
            'Use this path parameter to specify the evaluation period to use for the performance metrics.',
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
        'This call retrieves all the standards profiles for the associated seller.',
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function findSellerStandardsProfiles() {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ANALYTICS_API_PATH}/seller_standards_profile`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/analytics/resources/seller_standards_profile/methods/getSellerStandardsProfile */
  server.registerTool(
    'ebay_get_seller_standards_profile',
    {
      description:
        'This call retrieves a single standards profile for the associated seller.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        cycle: string()
          .min(1)
          .describe(
            'This path parameter is used to specify the cycle for which metrics and metadata will be retrieved.',
          ),
        program: string()
          .min(1)
          .describe(
            'This path parameter is used to specify the seller standards program for which metrics and metadata will be retrieved.',
          ),
      }),
    },
    async function getSellerStandardsProfile({ cycle, program }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ANALYTICS_API_PATH}/seller_standards_profile/${encodeURIComponent(program)}/${encodeURIComponent(cycle)}`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
        "This method returns a report that details the user traffic received by a seller's listings.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        dimension: string()
          .optional()
          .describe(
            'This query parameter specifies the dimension, or "attribute," that is applied to the report metric.',
          ),
        filter: string()
          .optional()
          .describe(
            'This query parameter refines the information returned in the traffic report.',
          ),
        metric: string()
          .optional()
          .describe(
            'This query parameter specifies the metrics you want covered in the report.',
          ),
        sort: string()
          .optional()
          .describe(
            'This query parameter sorts the report on the specified metric.',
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
