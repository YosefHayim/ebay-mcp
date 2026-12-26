import type { McpServer } from '@modelcontextprotocol/server';
import type { EbayClient } from '../../../ebay/client.js';
import { registerAdTools } from './ads.js';
import { registerAdGroupTools } from './ad-groups.js';
import { registerCampaignTools } from './campaigns.js';
import {
  registerKeywordTools,
  registerNegativeKeywordTools,
} from './keywords.js';
import {
  registerAdReportTools,
  registerAdReportMetadataTools,
  registerAdReportTaskTools,
} from './ad-reports.js';
import {
  registerItemPriceMarkdownTools,
  registerItemPromotionTools,
  registerPromotionTools,
  registerPromotionReportTools,
  registerPromotionSummaryReportTools,
} from './promotions.js';
import { registerEmailCampaignTools } from './email-campaigns.js';
import { registerSellerPromotionalOfferTools } from './seller-promotional-offers.js';
import { registerVideoAdTools } from './video-ads.js';

export function registerSellMarketingTools(
  server: McpServer,
  client: EbayClient,
): void {
  registerAdTools(server, client);
  registerAdGroupTools(server, client);
  registerCampaignTools(server, client);
  registerKeywordTools(server, client);
  registerNegativeKeywordTools(server, client);
  registerAdReportTools(server, client);
  registerAdReportMetadataTools(server, client);
  registerAdReportTaskTools(server, client);
  registerItemPriceMarkdownTools(server, client);
  registerItemPromotionTools(server, client);
  registerPromotionTools(server, client);
  registerPromotionReportTools(server, client);
  registerPromotionSummaryReportTools(server, client);
  registerEmailCampaignTools(server, client);
  registerVideoAdTools(server, client);
  registerSellerPromotionalOfferTools(server, client);
}
