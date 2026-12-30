import type { McpServer } from '@modelcontextprotocol/server';
import { object, string } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { METADATA_API_PATH } from './api-path.js';

export function registerShippingMarketplaceTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/metadata/resources/shipping:marketplace/methods/getExcludeShippingLocations */
  server.registerTool(
    'ebay_get_exclude_shipping_locations',
    {
      description:
        'Lists the locations a seller can exclude from shipping, in listings or fulfillment policies on a marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string()
          .min(1)
          .describe('The marketplace ID, such as EBAY_US.'),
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
        'Lists the handling times a marketplace supports, in business days after payment clears.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string()
          .min(1)
          .describe('The marketplace ID, such as EBAY_US.'),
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
        'Lists the shipping carriers a marketplace supports, with the values to send when adding tracking.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string()
          .min(1)
          .describe('The marketplace ID, such as EBAY_US.'),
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
        'Lists the locations a seller can ship to from a marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string()
          .min(1)
          .describe('The marketplace ID, such as EBAY_US.'),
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
        'Lists the shipping services of a marketplace, with shipping times and limits on package size and weight.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string()
          .min(1)
          .describe('The marketplace ID, such as EBAY_US.'),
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
