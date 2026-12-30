import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, int } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { EDELIVERY_API_PATH } from './api-path.js';

export function registerAddressPreferenceTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/address_preference/methods/getAddressPreferences */
  server.registerTool(
    'ebay_get_address_preferences',
    {
      description:
        "Lists the ship-from and return addresses saved in the seller's eDIS account. Only for Greater China sellers with an active eDIS account.",
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function getAddressPreferences() {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${EDELIVERY_API_PATH}/address_preference`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/address_preference/methods/createAddressPreference */
  server.registerTool(
    'ebay_create_address_preference',
    {
      description:
        'Saves a ship-from or return address in the eDIS account and returns its addressId, which ebay_create_package uses. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        createAddressPreferenceRequest: looseObject({}).describe(
          'eBay CreateAddressPreferenceRequest. Required: shipFromAddress with every field shown; district, city and province are eDIS codes. Such as {"shipFromAddress": {"type": "SHIP_FROM_ADDRESS", "name": "Warehouse", "contact": "Jane Doe", "company": "Example Ltd", "phone": "13800000000", "street1": "1 Example Road", "district": "<code>", "city": "<code>", "province": "<code>", "postcode": "518000", "countryCode": "CN"}}.',
        ),
      }),
    },
    async function createAddressPreference({ createAddressPreferenceRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${EDELIVERY_API_PATH}/address_preference`,
        tokenKind: 'user',
        document: createAddressPreferenceRequest,
      });
      return createToolReply(ebayReply);
    },
  );
}

export function registerAgentsTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/agents/methods/getAgents */
  server.registerTool(
    'ebay_get_agents',
    {
      description:
        "Lists the EU Authorized Representative agents in the seller's eDIS account, with their contact details, eBay IDs and the countries they support. Only for Greater China sellers with an active eDIS account.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        limit: int()
          .min(1)
          .max(200)
          .optional()
          .describe(
            'This query parameter sets the maximum number of agents to return on each page of the paginated response.',
          ),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'This query parameter specifies the number of agents to skip in the result set before returning the first agent in the paginated response.',
          ),
      }),
    },
    async function getAgents({ limit, offset }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${EDELIVERY_API_PATH}/agents`,
        tokenKind: 'user',
        query: { limit, offset },
      });
      return createToolReply(ebayReply);
    },
  );
}

export function registerBatteryQualificationsTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/battery_qualifications/methods/getBatteryQualifications */
  server.registerTool(
    'ebay_get_battery_qualifications',
    {
      description:
        'Lists the battery qualifications in the eDIS account, with the type, qualification ID, name and expiration date of each. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        limit: int()
          .min(1)
          .max(200)
          .optional()
          .describe(
            'This query parameter sets the maximum number of qualifications to return on each page of the paginated response.',
          ),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'This query parameter specifies the number of qualifications to skip in the result set before returning the first qualification in the paginated response.',
          ),
      }),
    },
    async function getBatteryQualifications({ limit, offset }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${EDELIVERY_API_PATH}/battery_qualifications`,
        tokenKind: 'user',
        query: { limit, offset },
      });
      return createToolReply(ebayReply);
    },
  );
}

export function registerConsignPreferenceTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/consign_preference/methods/getConsignPreferences */
  server.registerTool(
    'ebay_get_consign_preferences',
    {
      description:
        "Lists the pickup, drop-off and forward deployment consign addresses in the seller's eDIS account. Only for Greater China sellers with an active eDIS account.",
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function getConsignPreferences() {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${EDELIVERY_API_PATH}/consign_preference`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/consign_preference/methods/createConsignPreference */
  server.registerTool(
    'ebay_create_consign_preference',
    {
      description:
        'Saves a consign address in the eDIS account, such as a pickup or drop-off address, and returns its addressId, which ebay_create_package uses. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        createConsignPreferenceRequest: looseObject({}).describe(
          'eBay CreateConsignPreferenceRequest. Required: consignAddress with consignPreferenceName, type. DROP_OFF needs dropoffSiteId; PICK_UP needs pickupAddress and pickupTime. Such as {"consignAddress": {"consignPreferenceName": "My drop-off", "type": "DROP_OFF", "dropoffSiteId": "<site ID>"}}.',
        ),
      }),
    },
    async function createConsignPreference({ createConsignPreferenceRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${EDELIVERY_API_PATH}/consign_preference`,
        tokenKind: 'user',
        document: createConsignPreferenceRequest,
      });
      return createToolReply(ebayReply);
    },
  );
}

export function registerDropoffSitesTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/dropoff_sites/methods/getDropoffSites */
  server.registerTool(
    'ebay_get_dropoff_sites',
    {
      description:
        "Lists the drop-off sites of the seller's eDIS account, a page at a time. Only for Greater China sellers with an active eDIS account.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        limit: int()
          .min(1)
          .max(200)
          .optional()
          .describe(
            'This query parameter sets the maximum number of drop-off site locations to return on each page of the paginated response.',
          ),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'This query parameter specifies the number of drop-off site locations to skip in the result set before returning the first location in the paginated response.',
          ),
      }),
    },
    async function getDropoffSites({ limit, offset }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${EDELIVERY_API_PATH}/dropoff_sites`,
        tokenKind: 'user',
        query: { limit, offset },
      });
      return createToolReply(ebayReply);
    },
  );
}

export function registerCpscProfileTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/cpsc_profiles/methods/getCpscProfiles */
  server.registerTool(
    'ebay_get_cpsc_profiles',
    {
      description:
        'Lists the US product safety (CPSC) profiles saved in the eDIS account. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        limit: int()
          .min(1)
          .optional()
          .describe('The maximum number of profiles to return on each page.'),
        offset: int()
          .min(0)
          .optional()
          .describe('The number of profiles to skip before the first one.'),
      }),
    },
    async function getCpscProfiles({ limit, offset }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${EDELIVERY_API_PATH}/cpsc_profiles`,
        tokenKind: 'user',
        query: { limit, offset },
      });
      return createToolReply(ebayReply);
    },
  );
}

export function registerServicesTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/services/methods/getServices */
  server.registerTool(
    'ebay_get_services',
    {
      description:
        'Lists the shipping services eDIS offers, with the name, description and directions of each. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        limit: int()
          .min(1)
          .max(200)
          .optional()
          .describe(
            'This query parameter sets the maximum number of shipping services to return on each page of the paginated response.',
          ),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'This query parameter specifies the number of shipping services to skip in the result set before returning the first shipping service in the paginated response.',
          ),
      }),
    },
    async function getServices({ limit, offset }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${EDELIVERY_API_PATH}/services`,
        tokenKind: 'user',
        query: { limit, offset },
      });
      return createToolReply(ebayReply);
    },
  );
}
