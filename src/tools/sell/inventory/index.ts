import type { McpServer } from '@modelcontextprotocol/server';
import type { EbayClient } from '../../../ebay/client.js';
import {
  registerInventoryItemTools,
  registerProductCompatibilityTools,
} from './inventory-items.js';
import { registerInventoryItemGroupTools } from './inventory-item-groups.js';
import { registerListingTools } from './listings.js';
import { registerOfferTools } from './offers.js';
import { registerLocationTools } from './locations.js';

export function registerSellInventoryTools(
  server: McpServer,
  client: EbayClient,
): void {
  registerInventoryItemTools(server, client);
  registerProductCompatibilityTools(server, client);
  registerInventoryItemGroupTools(server, client);
  registerListingTools(server, client);
  registerOfferTools(server, client);
  registerLocationTools(server, client);
}
