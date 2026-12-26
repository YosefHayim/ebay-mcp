/** The Trading calls outside the trading family, most of which have a newer tool that does the same job. */
import type { McpServer } from '@modelcontextprotocol/server';

import type { EbayClient } from '../../../ebay/client.js';
import { registerTradingAccountTools } from './account.js';
import { registerTradingBuyerTools } from './buyer.js';
import { registerTradingFeedbackTools } from './feedback.js';
import { registerTradingListingTools } from './listings.js';
import { registerTradingMessageTools } from './messages.js';
import { registerTradingNotificationTools } from './notifications.js';
import { registerTradingOrderTools } from './orders.js';
import { registerTradingSiteDetailTools } from './site-details.js';

export function registerTradingOtherCallsTools(
  server: McpServer,
  client: EbayClient,
): void {
  registerTradingListingTools(server, client);
  registerTradingOrderTools(server, client);
  registerTradingMessageTools(server, client);
  registerTradingFeedbackTools(server, client);
  registerTradingAccountTools(server, client);
  registerTradingNotificationTools(server, client);
  registerTradingSiteDetailTools(server, client);
  registerTradingBuyerTools(server, client);
}
