import type { McpServer } from '@modelcontextprotocol/server';
import type { EbayClient } from '../../../ebay/client.js';
import { registerCustomPolicyTools } from './custom-policies.js';
import { registerFulfillmentPolicyTools } from './fulfillment-policies.js';
import { registerPaymentPolicyTools } from './payment-policies.js';
import { registerRateTableTools } from './rate-tables.js';
import { registerReturnPolicyTools } from './return-policies.js';
import { registerSalesTaxTools } from './sales-tax.js';
import {
  registerPaymentsProgramTools,
  registerOnboardingTools,
} from './payments-program.js';
import { registerProgramTools } from './programs.js';
import {
  registerPrivilegeTools,
  registerKycTools,
  registerAdvertisingEligibilityTools,
} from './seller-status.js';
import { registerSellerSubscriptionTools } from './subscription.js';

export function registerSellAccountTools(
  server: McpServer,
  client: EbayClient,
): void {
  registerCustomPolicyTools(server, client);
  registerFulfillmentPolicyTools(server, client);
  registerPaymentPolicyTools(server, client);
  registerPaymentsProgramTools(server, client);
  registerOnboardingTools(server, client);
  registerPrivilegeTools(server, client);
  registerProgramTools(server, client);
  registerRateTableTools(server, client);
  registerReturnPolicyTools(server, client);
  registerSalesTaxTools(server, client);
  registerSellerSubscriptionTools(server, client);
  registerKycTools(server, client);
  registerAdvertisingEligibilityTools(server, client);
}
