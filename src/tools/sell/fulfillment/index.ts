import type { McpServer } from '@modelcontextprotocol/server';
import type { EbayClient } from '../../../ebay/client.js';
import { registerOrderTools } from './orders.js';
import { registerShippingFulfillmentTools } from './shipping-fulfillments.js';
import { registerPaymentDisputeTools } from './payment-disputes.js';

export function registerSellFulfillmentTools(
  server: McpServer,
  client: EbayClient,
): void {
  registerOrderTools(server, client);
  registerShippingFulfillmentTools(server, client);
  registerPaymentDisputeTools(server, client);
}
