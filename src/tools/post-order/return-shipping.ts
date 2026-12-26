import type { McpServer } from '@modelcontextprotocol/server';
import { boolean, enum as choice, looseObject, object, string } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';
import { POST_ORDER_API_PATH } from './api-path.js';

const RETURN_ID_DESCRIPTION = 'The id of the return.';

export function registerPostOrderReturnShippingTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/Devzone/post-order/post-order_v2_return-returnid_tracking__get.html */
  server.registerTool(
    'ebay_get_shipment_tracking_info',
    {
      description:
        'Gets the tracking scans of a returned package. Uses the Post-Order call getShipmentTrackingInfo.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        returnId: string().min(1).describe(RETURN_ID_DESCRIPTION),
        carrierUsed: string()
          .optional()
          .describe('The carrier that ships the package.'),
        trackingNumber: string()
          .optional()
          .describe('The tracking number of the package.'),
      }),
    },
    async function getShipmentTrackingInfo({
      returnId,
      carrierUsed,
      trackingNumber,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${POST_ORDER_API_PATH}/return/${encodeURIComponent(returnId)}/tracking`,
        tokenKind: 'user',
        tokenPrefix: 'IAF',
        query: { carrier_used: carrierUsed, tracking_number: trackingNumber },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/Devzone/post-order/post-order_v2_return-returnid_add_shipping_label__post.html */
  server.registerTool(
    'ebay_add_shipping_label_info',
    {
      description:
        'Creates a return shipping label or tells the buyer about one. It can cost money and the buyer is told; ask the seller first. Prefer ebay_attach_return_shipment_label or ebay_record_return_label_sent_offline. Uses the Post-Order call addShippingLabelInfo.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        returnId: string().min(1).describe(RETURN_ID_DESCRIPTION),
        labelAction: choice([
          'NO_LABEL',
          'UPLOAD_LABEL',
          'MARK_AS_SENT',
          'EBAY_LABEL',
          'PURCHASE_LABEL',
          'AU_LABEL',
          'UNKNOWN',
        ]).describe('What to do about the return label.'),
        carrierEnum: string()
          .optional()
          .describe(
            'The carrier, such as USPS, UPS, FEDEX, DHL, ROYAL_MAIL or OTHER. Needed with trackingNumber.',
          ),
        carrierName: string()
          .optional()
          .describe('The name of the shipping carrier.'),
        trackingNumber: string()
          .optional()
          .describe('The tracking number on the label.'),
        fileId: string()
          .optional()
          .describe('A label file already uploaded to this return.'),
        forwardShippingLabelProvided: boolean()
          .optional()
          .describe('True when the buyer already has a return label.'),
        labelSentDate: looseObject({})
          .optional()
          .describe(
            'When the label was sent, for example {"value":"2026-01-31T10:00:00.000Z"}.',
          ),
        noLabelReason: choice([
          'ITEM_TOO_LARGE',
          'RETURN_TO_INTL_LOCATION',
          'OTHER',
          'REIMBURSE',
          'WORK_WITH_BUYER',
          'RETURN_TO_STORE',
        ])
          .optional()
          .describe('Why there is no label. Needed with NO_LABEL.'),
        returnLabelCost: looseObject({})
          .optional()
          .describe(
            'The cost of the label, for example {"value":5,"currency":"USD"}.',
          ),
        comments: looseObject({})
          .optional()
          .describe('eBay Text, for example {"content":"Label attached."}.'),
      }),
    },
    async function addShippingLabelInfo({ returnId, ...labelInfo }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${POST_ORDER_API_PATH}/return/${encodeURIComponent(returnId)}/add_shipping_label`,
        tokenKind: 'user',
        tokenPrefix: 'IAF',
        document: labelInfo,
      });
      return createToolReply(ebayReply);
    },
  );
}
