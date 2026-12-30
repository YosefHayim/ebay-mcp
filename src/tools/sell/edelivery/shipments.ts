import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { EDELIVERY_API_PATH } from './api-path.js';

export function registerActualCostsTools(
  server: McpServer,
  client: EbayClient,
): void {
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
      return createToolReply(ebayReply);
    },
  );
}

export function registerComplaintTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/complaint/methods/createComplaint */
  server.registerTool(
    'ebay_create_complaint',
    {
      description:
        'Files a complaint about an eDIS shipment, for a late pickup or an item lost in transit. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        addComplaintRequest: looseObject({}).describe(
          'eBay AddComplaintRequest. Required: complaintRequest with complaintDate, complaintReason, complaintType; a lost package also needs affectedPackages. Such as {"complaintRequest": {"complaintDate": "2026-01-15T10:00:00.000Z", "complaintReason": "Package not picked up", "complaintType": "ABNORMAL_PICKUP_COMPLAINT"}}.',
        ),
      }),
    },
    async function createComplaint({ addComplaintRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${EDELIVERY_API_PATH}/complaint`,
        tokenKind: 'user',
        document: addComplaintRequest,
      });
      return createToolReply(ebayReply);
    },
  );
}

export function registerHandoverSheetTools(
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
        trackingNumbers: string()
          .min(1)
          .describe(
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
      return createToolReply(ebayReply);
    },
  );
}

export function registerLabelsTools(
  server: McpServer,
  client: EbayClient,
): void {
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
        trackingNumbers: string()
          .min(1)
          .describe(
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
      return createToolReply(ebayReply);
    },
  );
}

export function registerTrackingTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/edelivery_international_shipping/resources/tracking/methods/getTracking */
  server.registerTool(
    'ebay_get_tracking',
    {
      description:
        'Returns the tracking events of one eDIS package, with the description, location, time and status of each. Only for Greater China sellers with an active eDIS account.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        trackingNumber: string()
          .min(1)
          .describe(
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
      return createToolReply(ebayReply);
    },
  );
}
