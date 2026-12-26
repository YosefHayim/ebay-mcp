import type { McpServer } from '@modelcontextprotocol/server';
import type { EbayClient } from '../../../ebay/client.js';
import {
  registerConfigTools,
  registerDestinationTools,
  registerPublicKeyTools,
} from './delivery-setup.js';
import { registerSubscriptionTools } from './subscriptions.js';
import { registerTopicTools } from './topics.js';

export function registerCommerceNotificationTools(
  server: McpServer,
  client: EbayClient,
): void {
  registerConfigTools(server, client);
  registerDestinationTools(server, client);
  registerPublicKeyTools(server, client);
  registerSubscriptionTools(server, client);
  registerTopicTools(server, client);
}
