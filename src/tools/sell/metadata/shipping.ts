import type { McpServer } from '@modelcontextprotocol/server';
import { object, string } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { METADATA_API_PATH } from './request-parts.js';

export function registerShippingMarketplaceTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/metadata/resources/shipping:marketplace/methods/getExcludeShippingLocations */
  server.registerTool(
    'ebay_get_exclude_shipping_locations',
    {
      description:
        'This method retrieves a list of locations that the seller can use as excluded shipping locations within their listings or in their fulfillment business policies for the specified marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string()
          .min(1)
          .describe(
            'This path parameter specifies the eBay marketplace for which excluded shipping locations information is retrieved.',
          ),
      }),
    },
    async function getExcludeShippingLocations({ marketplaceId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${METADATA_API_PATH}/shipping/marketplace/${encodeURIComponent(marketplaceId)}/get_exclude_shipping_locations`,
        tokenKind: 'application',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/metadata/resources/shipping:marketplace/methods/getHandlingTimes */
  server.registerTool(
    'ebay_get_handling_times',
    {
      description:
        'This method retrieves a list of supported handling times for the specified marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string()
          .min(1)
          .describe(
            'This path parameter specifies the eBay marketplace for which handling times information is retrieved.',
          ),
      }),
    },
    async function getHandlingTimes({ marketplaceId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${METADATA_API_PATH}/shipping/marketplace/${encodeURIComponent(marketplaceId)}/get_handling_times`,
        tokenKind: 'application',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/metadata/resources/shipping:marketplace/methods/getShippingCarriers */
  server.registerTool(
    'ebay_get_shipping_carriers',
    {
      description:
        'This method retrieves a list of supported shipping carriers for the specified marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string()
          .min(1)
          .describe(
            'This path parameter specifies the eBay marketplace for which shipping carriers information is retrieved.',
          ),
      }),
    },
    async function getShippingCarriers({ marketplaceId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${METADATA_API_PATH}/shipping/marketplace/${encodeURIComponent(marketplaceId)}/get_shipping_carriers`,
        tokenKind: 'application',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/metadata/resources/shipping:marketplace/methods/getShippingLocations */
  server.registerTool(
    'ebay_get_shipping_locations',
    {
      description:
        'This method retrieves a list of supported shipping locations for the specified marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string()
          .min(1)
          .describe(
            'This path parameter specifies the eBay marketplace for which shipping locations information is retrieved.',
          ),
      }),
    },
    async function getShippingLocations({ marketplaceId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${METADATA_API_PATH}/shipping/marketplace/${encodeURIComponent(marketplaceId)}/get_shipping_locations`,
        tokenKind: 'application',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/metadata/resources/shipping:marketplace/methods/getShippingServices */
  server.registerTool(
    'ebay_get_shipping_services',
    {
      description:
        'This method retrieves a list of shipping services supported for the specified marketplace, including valid shipping services, shipping times, and package constraints such as size and weight.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string()
          .min(1)
          .describe(
            'This path parameter specifies the eBay marketplace for which shipping services information is retrieved.',
          ),
      }),
    },
    async function getShippingServices({ marketplaceId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${METADATA_API_PATH}/shipping/marketplace/${encodeURIComponent(marketplaceId)}/get_shipping_services`,
        tokenKind: 'application',
      });
      return createToolReply(ebayReply);
    },
  );
}
