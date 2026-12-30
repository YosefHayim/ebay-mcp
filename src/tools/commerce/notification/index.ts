import type { McpServer } from '@modelcontextprotocol/server';
import type { EbayClient } from '../../../ebay/client.js';
import { registerConfigTools } from './config.js';
import { registerDestinationTools } from './destinations.js';
import { registerPublicKeyTools } from './public-keys.js';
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
