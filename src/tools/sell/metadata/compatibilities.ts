import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { METADATA_API_PATH } from './api-path.js';

export function registerCompatibilitiesTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/metadata/resources/compatibilities/methods/getCompatibilitiesBySpecification */
  server.registerTool(
    'ebay_get_compatibilities_by_specification',
    {
      description:
        "Finds what a part fits, as name and value pairs, from its specifications, such as a tire's dimensions.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        specificationRequest: looseObject({}).describe(
          'eBay SpecificationRequest, such as {"categoryId": "<leaf category ID>", "specifications": [{"propertyName": "Load Index", "propertyValue": "91"}]}.',
        ),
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
        'Lists the compatibility property names of a category that supports parts compatibility.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        propertyNamesRequest: looseObject({}).describe(
          'eBay PropertyNamesRequest. Required: categoryId. Such as {"categoryId": "<leaf category ID>"}.',
        ),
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
        'Lists the values of one compatibility property in a category. Get property names from ebay_get_compatibility_property_names.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        propertyValuesRequest: looseObject({}).describe(
          'eBay PropertyValuesRequest. Required: categoryId, propertyName. Such as {"categoryId": "<leaf category ID>", "propertyName": "Year"}.',
        ),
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
        'Lists the values of several compatibility properties in a category, narrowed by property filters you must send.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        multiCompatibilityPropertyValuesRequest: looseObject({}).describe(
          'eBay MultiCompatibilityPropertyValuesRequest. Required: categoryId, propertyNames, propertyFilters. Such as {"categoryId": "<leaf category ID>", "propertyNames": ["Trim", "Engine"], "propertyFilters": [{"propertyName": "Make", "propertyValue": "Toyota"}]}.',
        ),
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
        'Returns what one product fits, such as vehicle years, trims and engines, looked up by ePID, UPC or another product ID.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        productRequest: looseObject({}).describe(
          'eBay ProductRequest. Required: productIdentifier (epid, upc, ean, isbn or productId). Such as {"productIdentifier": {"epid": "<ePID>"}}.',
        ),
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
