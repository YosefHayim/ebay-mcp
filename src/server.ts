import { McpServer } from '@modelcontextprotocol/server';
import { object } from 'zod';

import type { EbayClient } from './ebay-client.js';
import { registerDeveloperAnalyticsTools } from './developer-analytics-tools.js';
import { registerDeveloperKeyManagementTools } from './developer-key-management-tools.js';
import { registerDeveloperClientRegistrationTools } from './developer-client-registration-tools.js';
import { registerSellInventoryTools } from './sell-inventory-tools.js';
import { registerSellFeedTools } from './sell-feed-tools.js';
import { registerCommerceMediaTools } from './commerce-media-tools.js';
import { registerSellStoresTools } from './sell-stores-tools.js';
import { registerSellMetadataTools } from './sell-metadata-tools.js';
import { registerCommerceTaxonomyTools } from './commerce-taxonomy-tools.js';
import { registerCommerceCharityTools } from './commerce-charity-tools.js';
import { registerSellAccountTools } from './sell-account-tools.js';
import { registerSellAccountV2Tools } from './sell-account-v2-tools.js';
import { registerSellFinancesTools } from './sell-finances-tools.js';
import { registerCommerceMessageTools } from './commerce-message-tools.js';
import { registerCommerceNotificationTools } from './commerce-notification-tools.js';
import { registerSellNegotiationTools } from './sell-negotiation-tools.js';
import { registerCommerceFeedbackTools } from './commerce-feedback-tools.js';
import { registerSellFulfillmentTools } from './sell-fulfillment-tools.js';
import { registerSellLogisticsTools } from './sell-logistics-tools.js';
import { registerSellMarketingTools } from './sell-marketing-tools.js';
import { registerSellRecommendationTools } from './sell-recommendation-tools.js';
import { registerSellAnalyticsTools } from './sell-analytics-tools.js';
import { registerCommerceTranslationTools } from './commerce-translation-tools.js';
import { registerCommerceIdentityTools } from './commerce-identity-tools.js';
import { registerSellEdeliveryTools } from './sell-edelivery-tools.js';
import { registerCommerceVeroTools } from './commerce-vero-tools.js';

export function createEbayMcpServer(client: EbayClient): McpServer {
  const server = new McpServer({ name: 'ebay', version: '3.0.0' });

  server.registerTool(
    'ebay_ping',
    {
      description: 'Check that the server is connected.',
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    function ping() {
      return { content: [{ type: 'text', text: 'ebay-mcp' }] };
    },
  );

  registerDeveloperAnalyticsTools(server, client);
  registerDeveloperKeyManagementTools(server, client);
  registerDeveloperClientRegistrationTools(server, client);
  registerSellInventoryTools(server, client);
  registerSellFeedTools(server, client);
  registerCommerceMediaTools(server, client);
  registerSellStoresTools(server, client);
  registerSellMetadataTools(server, client);
  registerCommerceTaxonomyTools(server, client);
  registerCommerceCharityTools(server, client);
  registerSellAccountTools(server, client);
  registerSellAccountV2Tools(server, client);
  registerSellFinancesTools(server, client);
  registerCommerceMessageTools(server, client);
  registerCommerceNotificationTools(server, client);
  registerSellNegotiationTools(server, client);
  registerCommerceFeedbackTools(server, client);
  registerSellFulfillmentTools(server, client);
  registerSellLogisticsTools(server, client);
  registerSellMarketingTools(server, client);
  registerSellRecommendationTools(server, client);
  registerSellAnalyticsTools(server, client);
  registerCommerceTranslationTools(server, client);
  registerCommerceIdentityTools(server, client);
  registerSellEdeliveryTools(server, client);
  registerCommerceVeroTools(server, client);

  return server;
}
