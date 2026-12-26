/** The eBay API families this server can expose, and the pick EBAY_MCP_TOOLS makes from them. */
import type { McpServer } from '@modelcontextprotocol/server';

import type { EbayClient } from '../ebay/client.js';
import { registerDeveloperAnalyticsTools } from './developer/analytics.js';
import { registerDeveloperKeyManagementTools } from './developer/key-management.js';
import { registerSellInventoryTools } from './sell/inventory/index.js';
import { registerSellInventoryMappingTools } from './sell/inventory-mapping.js';
import { registerSellListingTools } from './sell/listing/index.js';
import { registerSellOfferTools } from './sell/offer.js';
import { registerSellReturnTools } from './sell/return.js';
import { registerSellInquiryTools } from './sell/inquiry.js';
import { registerSellCancellationTools } from './sell/cancellation.js';
import { registerSellOrderTools } from './sell/order.js';
import { registerSellPurchaseQuoteTools } from './sell/purchase-quote.js';
import { registerSellLeadsTools } from './sell/leads.js';
import { registerCommerceUserNoteTools } from './commerce/user-note.js';
import { registerSellFeedTools } from './sell/feed/index.js';
import { registerCommerceMediaTools } from './commerce/media.js';
import { registerSellStoresTools } from './sell/stores.js';
import { registerSellMetadataTools } from './sell/metadata/index.js';
import { registerCommerceTaxonomyTools } from './commerce/taxonomy.js';
import { registerCommerceCharityTools } from './commerce/charity.js';
import { registerSellAccountTools } from './sell/account/index.js';
import { registerSellAccountV2Tools } from './sell/account-v2.js';
import { registerSellFinancesTools } from './sell/finances.js';
import { registerCommerceMessageTools } from './commerce/message.js';
import { registerCommerceNotificationTools } from './commerce/notification/index.js';
import { registerSellNegotiationTools } from './sell/negotiation.js';
import { registerCommerceFeedbackTools } from './commerce/feedback.js';
import { registerSellFulfillmentTools } from './sell/fulfillment/index.js';
import { registerSellLogisticsTools } from './sell/logistics.js';
import { registerSellMarketingTools } from './sell/marketing/index.js';
import { registerSellRecommendationTools } from './sell/recommendation.js';
import { registerSellAnalyticsTools } from './sell/analytics.js';
import { registerCommerceTranslationTools } from './commerce/translation.js';
import { registerCommerceIdentityTools } from './commerce/identity.js';
import { registerSellEdeliveryTools } from './sell/edelivery/index.js';
import { registerCommerceVeroTools } from './commerce/vero.js';
import { registerTradingTools } from './trading/seller-listings.js';
import { registerGraphqlTools } from './graphql.js';
import { registerBuyBrowseTools } from './buy/browse.js';
import { registerCommerceCatalogTools } from './commerce/catalog.js';
import { registerBuyMarketingTools } from './buy/marketing.js';
import { registerBuyDealTools } from './buy/deal.js';
import { registerBuyFeedTools } from './buy/feed.js';
import { registerBuyFeedBetaTools } from './buy/feed-beta.js';
import { registerBuyMarketplaceInsightsTools } from './buy/marketplace-insights.js';
import { registerBuyOrderTools } from './buy/order.js';
import { registerBuyOfferTools } from './buy/offer.js';
import { registerBuyOrderV1Tools } from './buy/order-v1.js';
import { registerBuyWatchListTools } from './buy/watch-list.js';
import { registerBuyItemCommitmentTools } from './buy/item-commitment.js';
import { registerBuyMakeOfferTools } from './buy/make-offer.js';
import { registerBuyPurchaseQuoteTools } from './buy/purchase-quote.js';
import { registerSellReturnRulesTools } from './sell/return-rules.js';
import { registerDeveloperSigningKeyTools } from './developer/signing-key.js';
import { registerDeveloperClientRegistrationTools } from './developer/client-registration.js';
import { registerTradingOtherCallsTools } from './trading/other-calls/index.js';
import { registerTradingBiddingTools } from './trading/bidding.js';
import { registerTradingTokenTools } from './trading/tokens.js';
import { registerPostOrderTools } from './post-order/index.js';
import { registerMerchandisingTools } from './merchandising.js';

export interface ToolFamily {
  /** The eBay API name, such as sell-inventory, used in EBAY_MCP_TOOLS. */
  familyName: string;
  registerTools: (server: McpServer, client: EbayClient) => void;
  /** True for families that can buy, bid or return a secret, and for the older APIs: they load only when EBAY_MCP_TOOLS names them. */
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
  { familyName: 'sell-offer', registerTools: registerSellOfferTools },
  { familyName: 'sell-return', registerTools: registerSellReturnTools },
  {
    familyName: 'sell-return-rules',
    registerTools: registerSellReturnRulesTools,
  },
  { familyName: 'sell-inquiry', registerTools: registerSellInquiryTools },
  {
    familyName: 'sell-cancellation',
    registerTools: registerSellCancellationTools,
  },
  { familyName: 'sell-order', registerTools: registerSellOrderTools },
  {
    familyName: 'sell-purchase-quote',
    registerTools: registerSellPurchaseQuoteTools,
  },
  { familyName: 'sell-leads', registerTools: registerSellLeadsTools },
  {
    familyName: 'commerce-user-note',
    registerTools: registerCommerceUserNoteTools,
  },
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
  { familyName: 'graphql', registerTools: registerGraphqlTools },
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
  { familyName: 'buy-watch-list', registerTools: registerBuyWatchListTools },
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
  {
    familyName: 'buy-order-v1',
    registerTools: registerBuyOrderV1Tools,
    isLoadedOnlyWhenNamed: true,
  },
  {
    familyName: 'buy-item-commitment',
    registerTools: registerBuyItemCommitmentTools,
    isLoadedOnlyWhenNamed: true,
  },
  {
    familyName: 'buy-make-offer',
    registerTools: registerBuyMakeOfferTools,
    isLoadedOnlyWhenNamed: true,
  },
  {
    familyName: 'buy-purchase-quote',
    registerTools: registerBuyPurchaseQuoteTools,
    isLoadedOnlyWhenNamed: true,
  },
  {
    familyName: 'developer-signing-key',
    registerTools: registerDeveloperSigningKeyTools,
    isLoadedOnlyWhenNamed: true,
  },
  {
    familyName: 'developer-client-registration',
    registerTools: registerDeveloperClientRegistrationTools,
    isLoadedOnlyWhenNamed: true,
  },
  {
    familyName: 'trading-other-calls',
    registerTools: registerTradingOtherCallsTools,
    isLoadedOnlyWhenNamed: true,
  },
  {
    familyName: 'trading-bidding',
    registerTools: registerTradingBiddingTools,
    isLoadedOnlyWhenNamed: true,
  },
  {
    familyName: 'trading-tokens',
    registerTools: registerTradingTokenTools,
    isLoadedOnlyWhenNamed: true,
  },
  {
    familyName: 'post-order',
    registerTools: registerPostOrderTools,
    isLoadedOnlyWhenNamed: true,
  },
  {
    familyName: 'merchandising',
    registerTools: registerMerchandisingTools,
    isLoadedOnlyWhenNamed: true,
  },
];

/** The families the name older-apis picks: eBay's older APIs, without the ones that bid or return a token. */
const OLDER_API_FAMILY_NAMES = [
  'trading-other-calls',
  'post-order',
  'merchandising',
];

/** Finds the family with this name, and stops with the valid names when there is none. */
function findToolFamily(familyName: string): ToolFamily {
  const toolFamily = TOOL_FAMILIES.find(function isNamedFamily(family) {
    return family.familyName == familyName;
  });

  if (toolFamily == null) {
    const knownFamilyNames = TOOL_FAMILIES.map(function pickFamilyName(family) {
      return family.familyName;
    });
    throw new Error(
      `Unknown EBAY_MCP_TOOLS family "${familyName}". Valid families: all, older-apis, ${knownFamilyNames.join(', ')}`,
    );
  }

  return toolFamily;
}

/** Picks the families named in EBAY_MCP_TOOLS. Null or the name all picks every family except those that load only when named. */
export function pickToolFamilies(familyNames: string[] | null): ToolFamily[] {
  const defaultFamilies = TOOL_FAMILIES.filter(
    function isLoadedByDefault(family) {
      return family.isLoadedOnlyWhenNamed != true;
    },
  );

  if (familyNames == null) {
    return defaultFamilies;
  }

  const pickedFamilies = new Set<ToolFamily>();

  for (const familyName of familyNames) {
    if (familyName == 'all') {
      for (const defaultFamily of defaultFamilies) {
        pickedFamilies.add(defaultFamily);
      }
    } else if (familyName == 'older-apis') {
      for (const olderFamilyName of OLDER_API_FAMILY_NAMES) {
        pickedFamilies.add(findToolFamily(olderFamilyName));
      }
    } else {
      pickedFamilies.add(findToolFamily(familyName));
    }
  }

  return [...pickedFamilies];
}
