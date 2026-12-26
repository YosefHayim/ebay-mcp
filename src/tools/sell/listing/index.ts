import type { McpServer } from '@modelcontextprotocol/server';
import type { EbayClient } from '../../../ebay/client.js';
import { registerExistingListingTools } from './existing-listings.js';
import { registerNewListingTools } from './new-listing.js';

export function registerSellListingTools(
  server: McpServer,
  client: EbayClient,
): void {
  registerNewListingTools(server, client);
  registerExistingListingTools(server, client);
}
