import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { EDELIVERY_API_PATH } from './request-parts.js';

export function registerBundleTools(
  server: McpServer,
  client: EbayClient,
): void {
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
      return createToolReply(ebayReply);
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
          .describe(
            'eBay CreateBundleRequest. Required: bundle with consignPreferenceId, trackingNumbers. Such as {"bundle": {"consignPreferenceId": "<ID>", "trackingNumbers": ["<tracking number>"]}}.',
          ),
      }),
    },
    async function createBundle({ createBundleRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${EDELIVERY_API_PATH}/bundle`,
        tokenKind: 'user',
        document: createBundleRequest,
      });
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
    },
  );
}
