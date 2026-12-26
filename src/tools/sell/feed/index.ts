import type { McpServer } from '@modelcontextprotocol/server';
import type { EbayClient } from '../../../ebay/client.js';
import { registerOrderTaskTools } from './order-tasks.js';
import { registerInventoryTaskTools } from './inventory-tasks.js';
import { registerScheduleTools } from './schedules.js';
import { registerTaskTools } from './tasks.js';
import { registerCustomerServiceMetricTaskTools } from './customer-service-metric-tasks.js';

export function registerSellFeedTools(
  server: McpServer,
  client: EbayClient,
): void {
  registerOrderTaskTools(server, client);
  registerInventoryTaskTools(server, client);
  registerScheduleTools(server, client);
  registerTaskTools(server, client);
  registerCustomerServiceMetricTaskTools(server, client);
}
