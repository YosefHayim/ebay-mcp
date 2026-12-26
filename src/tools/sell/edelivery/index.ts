import type { McpServer } from '@modelcontextprotocol/server';
import type { EbayClient } from '../../../ebay/client.js';
import { registerPackageTools } from './packages.js';
import { registerBundleTools } from './bundles.js';
import {
  registerActualCostsTools,
  registerComplaintTools,
  registerHandoverSheetTools,
  registerLabelsTools,
  registerTrackingTools,
} from './shipments.js';
import {
  registerAddressPreferenceTools,
  registerAgentsTools,
  registerBatteryQualificationsTools,
  registerConsignPreferenceTools,
  registerCpscProfileTools,
  registerDropoffSitesTools,
  registerServicesTools,
} from './account-setup.js';

export function registerSellEdeliveryTools(
  server: McpServer,
  client: EbayClient,
): void {
  registerActualCostsTools(server, client);
  registerAddressPreferenceTools(server, client);
  registerAgentsTools(server, client);
  registerBatteryQualificationsTools(server, client);
  registerBundleTools(server, client);
  registerComplaintTools(server, client);
  registerConsignPreferenceTools(server, client);
  registerCpscProfileTools(server, client);
  registerDropoffSitesTools(server, client);
  registerHandoverSheetTools(server, client);
  registerLabelsTools(server, client);
  registerPackageTools(server, client);
  registerServicesTools(server, client);
  registerTrackingTools(server, client);
}
