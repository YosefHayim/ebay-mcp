/** The eBay API families this server can expose, and the pick EBAY_MCP_TOOLS makes from them. */
import type { McpServer } from '@modelcontextprotocol/server';

import type { EbayClient } from '../ebay/ebay-client.js';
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
import { registerTradingTools } from './trading-tools.js';

export interface ToolFamily {
  /** The eBay API name, such as sell-inventory, used in EBAY_MCP_TOOLS. */
  familyName: string;
  registerTools: (server: McpServer, client: EbayClient) => void;
}

const TOOL_FAMILIES: ToolFamily[] = [
  {
    familyName: 'developer-analytics',
    registerTools: registerDeveloperAnalyticsTools,
  },
  {
    familyName: 'developer-key-management',
    registerTools: registerDeveloperKeyManagementTools,
  },
  {
    familyName: 'developer-client-registration',
    registerTools: registerDeveloperClientRegistrationTools,
  },
  { familyName: 'sell-inventory', registerTools: registerSellInventoryTools },
  { familyName: 'sell-feed', registerTools: registerSellFeedTools },
  { familyName: 'commerce-media', registerTools: registerCommerceMediaTools },
  { familyName: 'sell-stores', registerTools: registerSellStoresTools },
  { familyName: 'sell-metadata', registerTools: registerSellMetadataTools },
  {
    familyName: 'commerce-taxonomy',
    registerTools: registerCommerceTaxonomyTools,
  },
  {
    familyName: 'commerce-charity',
    registerTools: registerCommerceCharityTools,
  },
  { familyName: 'sell-account', registerTools: registerSellAccountTools },
  { familyName: 'sell-account-v2', registerTools: registerSellAccountV2Tools },
  { familyName: 'sell-finances', registerTools: registerSellFinancesTools },
  {
    familyName: 'commerce-message',
    registerTools: registerCommerceMessageTools,
  },
  {
    familyName: 'commerce-notification',
    registerTools: registerCommerceNotificationTools,
  },
  {
    familyName: 'sell-negotiation',
    registerTools: registerSellNegotiationTools,
  },
  {
    familyName: 'commerce-feedback',
    registerTools: registerCommerceFeedbackTools,
  },
  {
    familyName: 'sell-fulfillment',
    registerTools: registerSellFulfillmentTools,
  },
  { familyName: 'sell-logistics', registerTools: registerSellLogisticsTools },
  { familyName: 'sell-marketing', registerTools: registerSellMarketingTools },
  {
    familyName: 'sell-recommendation',
    registerTools: registerSellRecommendationTools,
  },
  { familyName: 'sell-analytics', registerTools: registerSellAnalyticsTools },
  {
    familyName: 'commerce-translation',
    registerTools: registerCommerceTranslationTools,
  },
  {
    familyName: 'commerce-identity',
    registerTools: registerCommerceIdentityTools,
  },
  { familyName: 'sell-edelivery', registerTools: registerSellEdeliveryTools },
  { familyName: 'commerce-vero', registerTools: registerCommerceVeroTools },
  { familyName: 'trading', registerTools: registerTradingTools },
];

/** Picks the families named in EBAY_MCP_TOOLS, or every family for null. */
export function pickToolFamilies(familyNames: string[] | null): ToolFamily[] {
  const isEveryFamily = familyNames == null;

  if (isEveryFamily) {
    return TOOL_FAMILIES;
  }

  const pickedFamilies: ToolFamily[] = [];

  for (const familyName of familyNames) {
    const toolFamily = TOOL_FAMILIES.find(function isNamedFamily(family) {
      return family.familyName == familyName;
    });
    const isUnknownFamily = toolFamily == null;

    if (isUnknownFamily) {
      const knownFamilyNames = TOOL_FAMILIES.map(
        function pickFamilyName(family) {
          return family.familyName;
        },
      );
      throw new Error(
        `Unknown EBAY_MCP_TOOLS family "${familyName}". Valid families: ${knownFamilyNames.join(', ')}`,
      );
    }

    pickedFamilies.push(toolFamily);
  }

  return pickedFamilies;
}
