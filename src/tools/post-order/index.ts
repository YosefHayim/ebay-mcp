import type { McpServer } from '@modelcontextprotocol/server';
import type { EbayClient } from '../../ebay/client.js';
import { registerPostOrderReturnTools } from './returns.js';
import { registerPostOrderReturnShippingTools } from './return-shipping.js';
import { registerPostOrderReturnFileTools } from './return-files.js';
import { registerPostOrderReturnPreferenceTools } from './return-preferences.js';
import { registerPostOrderInquiryTools } from './inquiries.js';
import { registerPostOrderCancellationTools } from './cancellations.js';
import { registerPostOrderCaseTools } from './cases.js';

export function registerPostOrderTools(
  server: McpServer,
  client: EbayClient,
): void {
  registerPostOrderReturnTools(server, client);
  registerPostOrderReturnShippingTools(server, client);
  registerPostOrderReturnFileTools(server, client);
  registerPostOrderReturnPreferenceTools(server, client);
  registerPostOrderInquiryTools(server, client);
  registerPostOrderCancellationTools(server, client);
  registerPostOrderCaseTools(server, client);
}
