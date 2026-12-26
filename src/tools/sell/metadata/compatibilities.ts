import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { METADATA_API_PATH } from './request-parts.js';

export function registerCompatibilitiesTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/metadata/resources/compatibilities/methods/getCompatibilitiesBySpecification */
  server.registerTool(
    'ebay_get_compatibilities_by_specification',
    {
      description:
        'This method is used to retrieve all compatible application name-value pairs for a part based on the provided specification(s).',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        specificationRequest: looseObject({})
          .optional()
          .describe('eBay SpecificationRequest.'),
      }),
    },
    async function getCompatibilitiesBySpecification({ specificationRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${METADATA_API_PATH}/compatibilities/get_compatibilities_by_specification`,
        tokenKind: 'application',
        document: specificationRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/metadata/resources/compatibilities/methods/getCompatibilityPropertyNames */
  server.registerTool(
    'ebay_get_compatibility_property_names',
    {
      description:
        'This method is used to retrieve product compatibility property names for the specified compatibility-enabled category.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        propertyNamesRequest: looseObject({})
          .optional()
          .describe('eBay PropertyNamesRequest.'),
      }),
    },
    async function getCompatibilityPropertyNames({ propertyNamesRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${METADATA_API_PATH}/compatibilities/get_compatibility_property_names`,
        tokenKind: 'application',
        document: propertyNamesRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/metadata/resources/compatibilities/methods/getCompatibilityPropertyValues */
  server.registerTool(
    'ebay_metadata_get_compatibility_property_values',
    {
      description:
        'This method is used to retrieve product compatibility property values associated with a single property name, in the specified category.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        propertyValuesRequest: looseObject({})
          .optional()
          .describe('eBay PropertyValuesRequest.'),
      }),
    },
    async function getCompatibilityPropertyValues({ propertyValuesRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${METADATA_API_PATH}/compatibilities/get_compatibility_property_values`,
        tokenKind: 'application',
        document: propertyValuesRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/metadata/resources/compatibilities/methods/getMultiCompatibilityPropertyValues */
  server.registerTool(
    'ebay_get_multi_compatibility_property_values',
    {
      description:
        'This method is used to retrieve product compatibility property values associated with multiple property names, in the specified category.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        multiCompatibilityPropertyValuesRequest: looseObject({})
          .optional()
          .describe('eBay MultiCompatibilityPropertyValuesRequest.'),
      }),
    },
    async function getMultiCompatibilityPropertyValues({
      multiCompatibilityPropertyValuesRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${METADATA_API_PATH}/compatibilities/get_multi_compatibility_property_values`,
        tokenKind: 'application',
        document: multiCompatibilityPropertyValuesRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/metadata/resources/compatibilities/methods/getProductCompatibilities */
  server.registerTool(
    'ebay_get_product_compatibilities',
    {
      description:
        'This method is used to retrieve all available item compatibility details for the specified product.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        productRequest: looseObject({})
          .optional()
          .describe('eBay ProductRequest.'),
      }),
    },
    async function getProductCompatibilities({ productRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${METADATA_API_PATH}/compatibilities/get_product_compatibilities`,
        tokenKind: 'application',
        document: productRequest,
      });
      return createToolReply(ebayReply);
    },
  );
}
