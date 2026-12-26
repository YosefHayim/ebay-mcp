import type { McpServer } from '@modelcontextprotocol/server';
import type { EbayClient } from '../../../ebay/client.js';
import {
  registerMarketplaceTools,
  registerCountryTools,
} from './marketplaces.js';
import { registerCompatibilitiesTools } from './compatibilities.js';
import { registerShippingMarketplaceTools } from './shipping.js';

export function registerSellMetadataTools(
  server: McpServer,
  client: EbayClient,
): void {
  registerMarketplaceTools(server, client);
  registerCompatibilitiesTools(server, client);
  registerShippingMarketplaceTools(server, client);
  registerCountryTools(server, client);
}
