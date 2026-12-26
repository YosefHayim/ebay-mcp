import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';

import type { EbayClient } from '../ebay/ebay-client.js';

const EDELIVERY_API_PATH = '/sell/edelivery_international_shipping/v1';

function registerActualCostsTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/actual_costs/methods/getActualCosts */
  server.registerTool(
    'ebay_get_actual_costs',
    {
      description:
        'Returns the actual weight and cost of eDIS packages, found by tracking numbers or by a date range, not both. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        trackingNumbers: string()
          .optional()
          .describe(
            'This query parameter specifies the tracking number(s) of the package(s) for which to retrieve the actual weight and cost.',
          ),
        transBeginTime: string()
          .optional()
          .describe(
            'This query parameter specifies the start time of a transaction in UTC format.',
          ),
        transEndTime: string()
          .optional()
          .describe(
            'This query parameter specifies ending time of a transaction in UTC format.',
          ),
      }),
    },
    async function getActualCosts({
      trackingNumbers,
      transBeginTime,
      transEndTime,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${EDELIVERY_API_PATH}/actual_costs`,
        tokenKind: 'user',
        query: {
          tracking_numbers: trackingNumbers,
          trans_begin_time: transBeginTime,
          trans_end_time: transEndTime,
        },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerAddressPreferenceTools(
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
        createAddressPreferenceRequest: looseObject({})
          .optional()
          .describe('eBay CreateAddressPreferenceRequest.'),
      }),
    },
    async function createAddressPreference({ createAddressPreferenceRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${EDELIVERY_API_PATH}/address_preference`,
        tokenKind: 'user',
        document: createAddressPreferenceRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerAgentsTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/agents/methods/getAgents */
  server.registerTool(
    'ebay_get_agents',
    {
      description:
        "Lists the EU Authorized Representative agents in the seller's eDIS account, with their contact details, eBay IDs and the countries they support. Only for Greater China sellers with an active eDIS account.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        limit: string()
          .optional()
          .describe(
            'This query parameter sets the maximum number of agents to return on each page of the paginated response.',
          ),
        offset: string()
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerBatteryQualificationsTools(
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
        limit: string()
          .optional()
          .describe(
            'This query parameter sets the maximum number of qualifications to return on each page of the paginated response.',
          ),
        offset: string()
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerBundleTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/bundle/methods/cancelBundle */
  server.registerTool(
    'ebay_cancel_bundle',
    {
      description:
        'Cancels one eDIS bundle of packages. A bundle that is being processed cannot be canceled. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        bundleId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the bundle being canceled.',
          ),
      }),
    },
    async function cancelBundle({ bundleId }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${EDELIVERY_API_PATH}/bundle/${encodeURIComponent(bundleId)}/cancel`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/bundle/methods/createBundle */
  server.registerTool(
    'ebay_create_bundle',
    {
      description:
        'Groups several eDIS packages into one bundle, from their tracking numbers and a consign address, and returns its bundleId. Keep the bundleId: eBay has no call that looks it up later. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        createBundleRequest: looseObject({})
          .optional()
          .describe('eBay CreateBundleRequest.'),
      }),
    },
    async function createBundle({ createBundleRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${EDELIVERY_API_PATH}/bundle`,
        tokenKind: 'user',
        document: createBundleRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/bundle/methods/getBundle */
  server.registerTool(
    'ebay_get_bundle',
    {
      description:
        'Returns one eDIS bundle by its bundleId, such as its consign preference ID and the tracking numbers of its packages. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        bundleId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the bundle being retrieved.',
          ),
      }),
    },
    async function getBundle({ bundleId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${EDELIVERY_API_PATH}/bundle/${encodeURIComponent(bundleId)}`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/bundle/methods/getBundleLabel */
  server.registerTool(
    'ebay_get_bundle_label',
    {
      description:
        'Returns the label of one eDIS bundle as base64 text that can be converted to a PDF. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        bundleId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the bundle for which to retrieve a label.',
          ),
      }),
    },
    async function getBundleLabel({ bundleId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${EDELIVERY_API_PATH}/bundle/${encodeURIComponent(bundleId)}/label`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerComplaintTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/complaint/methods/createComplaint */
  server.registerTool(
    'ebay_create_complaint',
    {
      description:
        'Files a complaint about an eDIS shipment, for a late pickup or an item lost in transit. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        addComplaintRequest: looseObject({})
          .optional()
          .describe('eBay AddComplaintRequest.'),
      }),
    },
    async function createComplaint({ addComplaintRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${EDELIVERY_API_PATH}/complaint`,
        tokenKind: 'user',
        document: addComplaintRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerConsignPreferenceTools(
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
        createConsignPreferenceRequest: looseObject({})
          .optional()
          .describe('eBay CreateConsignPreferenceRequest.'),
      }),
    },
    async function createConsignPreference({ createConsignPreferenceRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${EDELIVERY_API_PATH}/consign_preference`,
        tokenKind: 'user',
        document: createConsignPreferenceRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerDropoffSitesTools(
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
        limit: string()
          .optional()
          .describe(
            'This query parameter sets the maximum number of drop-off site locations to return on each page of the paginated response.',
          ),
        offset: string()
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerHandoverSheetTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/handover_sheet/methods/getHandoverSheet */
  server.registerTool(
    'ebay_get_handover_sheet',
    {
      description:
        'Returns one handover sheet, as base64 text, for the eDIS packages in a pickup request, to confirm with the pickup contact. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        trackingNumbers: string().describe(
          'This query parameter specifies an array of tracking numbers for the packages for which to retrieve a handover sheet.',
        ),
      }),
    },
    async function getHandoverSheet({ trackingNumbers }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${EDELIVERY_API_PATH}/handover_sheet`,
        tokenKind: 'user',
        query: { tracking_numbers: trackingNumbers },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerLabelsTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/labels/methods/getLabels */
  server.registerTool(
    'ebay_get_labels',
    {
      description:
        'Returns the shipping label of each eDIS tracking number as base64 text that can be converted to a PDF. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        pageSize: string()
          .optional()
          .describe(
            'This query parameter specifies the page size of the retrieved shipping labels.',
          ),
        printPreference: string()
          .optional()
          .describe(
            'This query parameter specifies one or more printing preferences to be set when retrieving shipping labels.',
          ),
        trackingNumbers: string().describe(
          'This query parameter specifies an array of tracking numbers of the packages for which to retrieve shipping labels.',
        ),
      }),
    },
    async function getLabels({ pageSize, printPreference, trackingNumbers }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${EDELIVERY_API_PATH}/labels`,
        tokenKind: 'user',
        query: {
          page_size: pageSize,
          print_preference: printPreference,
          tracking_numbers: trackingNumbers,
        },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerPackageTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/package/methods/bulkCancelPackages */
  server.registerTool(
    'ebay_bulk_cancel_packages',
    {
      description:
        'Cancels several eDIS packages and their tracking numbers. A package that is being processed cannot be canceled. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        cancelPackagesRequest: looseObject({})
          .optional()
          .describe('eBay CancelPackagesRequest.'),
      }),
    },
    async function bulkCancelPackages({ cancelPackagesRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${EDELIVERY_API_PATH}/package/bulk_cancel_packages`,
        tokenKind: 'user',
        document: cancelPackagesRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/package/methods/bulkConfirmPackages */
  server.registerTool(
    'ebay_bulk_confirm_packages',
    {
      description:
        "Confirms the shipping orders of several eDIS packages. This holds the estimated cost in the seller's wallet and sends the pickup request. Only for Greater China sellers with an active eDIS account.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        confirmPackagesRequest: looseObject({})
          .optional()
          .describe('eBay ConfirmPackagesRequest.'),
      }),
    },
    async function bulkConfirmPackages({ confirmPackagesRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${EDELIVERY_API_PATH}/package/bulk_confirm_packages`,
        tokenKind: 'user',
        document: confirmPackagesRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/package/methods/bulkDeletePackages */
  server.registerTool(
    'ebay_bulk_delete_packages',
    {
      description:
        'Deletes several eDIS packages. Cancel them first with ebay_bulk_cancel_packages or ebay_cancel_package. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        deletePackagesRequest: looseObject({})
          .optional()
          .describe('eBay DeletePackagesRequest.'),
      }),
    },
    async function bulkDeletePackages({ deletePackagesRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${EDELIVERY_API_PATH}/package/bulk_delete_packages`,
        tokenKind: 'user',
        document: deletePackagesRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/package/methods/cancelPackage */
  server.registerTool(
    'ebay_cancel_package',
    {
      description:
        'Cancels one eDIS package and its tracking number. A package that is being processed cannot be canceled. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        packageId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the package being canceled.',
          ),
      }),
    },
    async function cancelPackage({ packageId }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${EDELIVERY_API_PATH}/package/${encodeURIComponent(packageId)}/cancel`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/package/methods/clonePackage */
  server.registerTool(
    'ebay_clone_package',
    {
      description:
        'Copies an eDIS package to send it again, with the details it was created with. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        packageId: string()
          .min(1)
          .describe(
            'This path parameter specifies the packageId value of the package to be cloned.',
          ),
      }),
    },
    async function clonePackage({ packageId }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${EDELIVERY_API_PATH}/package/${encodeURIComponent(packageId)}/clone`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/package/methods/confirmPackage */
  server.registerTool(
    'ebay_confirm_package',
    {
      description:
        "Confirms the shipping order of one eDIS package. This holds the estimated cost in the seller's wallet and sends the pickup request. Only for Greater China sellers with an active eDIS account.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        packageId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the package you wish to be confirmed.',
          ),
      }),
    },
    async function confirmPackage({ packageId }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${EDELIVERY_API_PATH}/package/${encodeURIComponent(packageId)}/confirm`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/package/methods/createPackage */
  server.registerTool(
    'ebay_create_package',
    {
      description:
        'Creates an eDIS package for an order, from its size, weight, addresses and items, and returns its packageId and tracking number. Keep the packageId. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        addPackageRequest: looseObject({})
          .optional()
          .describe('eBay AddPackageRequest.'),
      }),
    },
    async function createPackage({ addPackageRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${EDELIVERY_API_PATH}/package`,
        tokenKind: 'user',
        document: addPackageRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/package/methods/getPackage */
  server.registerTool(
    'ebay_get_package',
    {
      description:
        'Returns one eDIS package by its packageId, with its size, weight, addresses and items. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        packageId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the package being retrieved.',
          ),
      }),
    },
    async function getPackage({ packageId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${EDELIVERY_API_PATH}/package/${encodeURIComponent(packageId)}`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/package/methods/deletePackage */
  server.registerTool(
    'ebay_delete_package',
    {
      description:
        'Deletes one eDIS package. Cancel it first with ebay_cancel_package. Only for Greater China sellers with an active eDIS account.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        packageId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the package being deleted.',
          ),
      }),
    },
    async function deletePackage({ packageId }) {
      const ebayReply = await client.sendRequest({
        method: 'DELETE',
        path: `${EDELIVERY_API_PATH}/package/${encodeURIComponent(packageId)}`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/package/methods/getPackagesByLineItemID */
  server.registerTool(
    'ebay_get_packages_by_line_item_id',
    {
      description:
        'Finds the eDIS packages of one order line item. Use ebay_get_package for the full details of a package. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        orderLineItemId: string()
          .min(1)
          .describe(
            'This path parameter can be used to specify the unique identifier of the line item that is part of the package being retrieved.',
          ),
      }),
    },
    async function getPackagesByLineItemID({ orderLineItemId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${EDELIVERY_API_PATH}/package/${encodeURIComponent(orderLineItemId)}/item`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerServicesTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/services/methods/getServices */
  server.registerTool(
    'ebay_get_services',
    {
      description:
        'Lists the shipping services eDIS offers, with the name, description and directions of each. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        limit: string()
          .optional()
          .describe(
            'This query parameter sets the maximum number of shipping services to return on each page of the paginated response.',
          ),
        offset: string()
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerTrackingTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/tracking/methods/getTracking */
  server.registerTool(
    'ebay_get_tracking',
    {
      description:
        'Returns the tracking events of one eDIS package, with the description, location, time and status of each. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        trackingNumber: string().describe(
          'This query parameter specifies the tracking number for which to retrieve current tracking event details.',
        ),
      }),
    },
    async function getTracking({ trackingNumber }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${EDELIVERY_API_PATH}/tracking`,
        tokenKind: 'user',
        query: { tracking_number: trackingNumber },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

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
  registerDropoffSitesTools(server, client);
  registerHandoverSheetTools(server, client);
  registerLabelsTools(server, client);
  registerPackageTools(server, client);
  registerServicesTools(server, client);
  registerTrackingTools(server, client);
}
