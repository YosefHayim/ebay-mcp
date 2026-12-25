/** The eBay API families this server can expose, and the pick EBAY_MCP_TOOLS makes from them. */
import type { McpServer } from '@modelcontextprotocol/server';

import type { EbayClient } from '../ebay/ebay-client.js';
import { registerDeveloperAnalyticsTools } from './developer-analytics-tools.js';
import { registerDeveloperKeyManagementTools } from './developer-key-management-tools.js';
import { registerSellInventoryTools } from './sell-inventory-tools.js';
import { registerSellInventoryMappingTools } from './sell-inventory-mapping-tools.js';
import { registerSellListingTools } from './sell-listing-tools.js';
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
import { registerBuyBrowseTools } from './buy-browse-tools.js';
import { registerCommerceCatalogTools } from './commerce-catalog-tools.js';
import { registerBuyMarketingTools } from './buy-marketing-tools.js';
import { registerBuyDealTools } from './buy-deal-tools.js';
import { registerBuyFeedTools } from './buy-feed-tools.js';
import { registerBuyFeedBetaTools } from './buy-feed-beta-tools.js';
import { registerBuyMarketplaceInsightsTools } from './buy-marketplace-insights-tools.js';
import { registerBuyOrderTools } from './buy-order-tools.js';
import { registerBuyOfferTools } from './buy-offer-tools.js';

export interface ToolFamily {
  /** The eBay API name, such as sell-inventory, used in EBAY_MCP_TOOLS. */
  familyName: string;
  registerTools: (server: McpServer, client: EbayClient) => void;
  /** True for families that can buy or bid: they load only when EBAY_MCP_TOOLS names them. */
  isLoadedOnlyWhenNamed?: boolean;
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
  { familyName: 'sell-inventory', registerTools: registerSellInventoryTools },
  {
    familyName: 'sell-inventory-mapping',
    registerTools: registerSellInventoryMappingTools,
  },
  { familyName: 'sell-listing', registerTools: registerSellListingTools },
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
  { familyName: 'buy-browse', registerTools: registerBuyBrowseTools },
  {
    familyName: 'commerce-catalog',
    registerTools: registerCommerceCatalogTools,
  },
  { familyName: 'buy-marketing', registerTools: registerBuyMarketingTools },
  { familyName: 'buy-deal', registerTools: registerBuyDealTools },
  { familyName: 'buy-feed', registerTools: registerBuyFeedTools },
  { familyName: 'buy-feed-beta', registerTools: registerBuyFeedBetaTools },
  {
    familyName: 'buy-marketplace-insights',
    registerTools: registerBuyMarketplaceInsightsTools,
  },
  {
    familyName: 'buy-order',
    registerTools: registerBuyOrderTools,
    isLoadedOnlyWhenNamed: true,
  },
  {
    familyName: 'buy-offer',
    registerTools: registerBuyOfferTools,
    isLoadedOnlyWhenNamed: true,
  },
];

/** Finds the family with this name, and stops with the valid names when there is none. */
function findToolFamily(familyName: string): ToolFamily {
  const toolFamily = TOOL_FAMILIES.find(function isNamedFamily(family) {
    return family.familyName == familyName;
  });
  const isUnknownFamily = toolFamily == null;

  if (isUnknownFamily) {
    const knownFamilyNames = TOOL_FAMILIES.map(function pickFamilyName(family) {
      return family.familyName;
    });
    throw new Error(
      `Unknown EBAY_MCP_TOOLS family "${familyName}". Valid families: all, ${knownFamilyNames.join(', ')}`,
    );
  }

  return toolFamily;
}

/** Picks the families named in EBAY_MCP_TOOLS. Null or the name all picks every family except those that can buy or bid. */
export function pickToolFamilies(familyNames: string[] | null): ToolFamily[] {
  const defaultFamilies = TOOL_FAMILIES.filter(
    function isLoadedByDefault(family) {
      return family.isLoadedOnlyWhenNamed != true;
    },
  );
  const isEveryDefaultFamily = familyNames == null;

  if (isEveryDefaultFamily) {
    return defaultFamilies;
  }

  const pickedFamilies = new Set<ToolFamily>();

  for (const familyName of familyNames) {
    const isAllFamilies = familyName == 'all';

    if (isAllFamilies) {
      for (const defaultFamily of defaultFamilies) {
        pickedFamilies.add(defaultFamily);
      }
    } else {
      pickedFamilies.add(findToolFamily(familyName));
    }
  }

  return [...pickedFamilies];
}
