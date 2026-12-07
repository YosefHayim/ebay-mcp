import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';

import type { EbayClient } from '../ebay/ebay-client.js';

const METADATA_API_PATH = '/sell/metadata/v1';
const filterField = string()
  .optional()
  .describe(
    'This query parameter limits the response by only returning metadata for the specified leaf categories.',
  );
const marketplaceIdField = string()
  .min(1)
  .describe(
    'This path parameter specifies the eBay marketplace for which policy information is retrieved.',
  );

function registerMarketplaceTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/sell/metadata/resources/marketplace/methods/getAutomotivePartsCompatibilityPolicies */
  server.registerTool(
    'ebay_get_automotive_parts_compatibility_policies',
    {
      description:
        'This method returns the eBay policies that define how to list automotive parts compatibility items in the categories of the specified marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: string()
          .optional()
          .describe(
            'This query parameter limits the response by returning policy information for only the selected sections of the category tree.',
          ),
        marketplaceId: marketplaceIdField,
      }),
    },
    async function getAutomotivePartsCompatibilityPolicies({
      filter,
      marketplaceId,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${METADATA_API_PATH}/marketplace/${encodeURIComponent(marketplaceId)}/get_automotive_parts_compatibility_policies`,
        tokenKind: 'application',
        query: { filter },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/metadata/resources/marketplace/methods/getCategoryPolicies */
  server.registerTool(
    'ebay_get_category_policies',
    {
      description:
        'This method returns eBay category policy metadata for all leaf categories on the specified marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: filterField,
        marketplaceId: marketplaceIdField,
      }),
    },
    async function getCategoryPolicies({ filter, marketplaceId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${METADATA_API_PATH}/marketplace/${encodeURIComponent(marketplaceId)}/get_category_policies`,
        tokenKind: 'application',
        query: { filter },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/metadata/resources/marketplace/methods/getClassifiedAdPolicies */
  server.registerTool(
    'ebay_get_classified_ad_policies',
    {
      description:
        'This method returns eBay classified ad policy metadata for all leaf categories on the specified marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: filterField,
        marketplaceId: marketplaceIdField,
      }),
    },
    async function getClassifiedAdPolicies({ filter, marketplaceId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${METADATA_API_PATH}/marketplace/${encodeURIComponent(marketplaceId)}/get_classified_ad_policies`,
        tokenKind: 'application',
        query: { filter },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/metadata/resources/marketplace/methods/getCurrencies */
  server.registerTool(
    'ebay_get_currencies',
    {
      description:
        'This method returns the default currency used by the eBay marketplace specified in the request.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string()
          .min(1)
          .describe(
            'This path parameter specifies the eBay marketplace for which currency information is retrieved.',
          ),
      }),
    },
    async function getCurrencies({ marketplaceId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${METADATA_API_PATH}/marketplace/${encodeURIComponent(marketplaceId)}/get_currencies`,
        tokenKind: 'application',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/metadata/resources/marketplace/methods/getExtendedProducerResponsibilityPolicies */
  server.registerTool(
    'ebay_get_extended_producer_responsibility_policies',
    {
      description:
        'This method returns the Extended Producer Responsibility policies for one, multiple, or all eBay categories in an eBay marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: string()
          .optional()
          .describe(
            'A query parameter that can be used to limit the response by returning policy information for only the selected sections of the category tree.',
          ),
        marketplaceId: string()
          .min(1)
          .describe(
            'This path parameter specifies the eBay marketplace for which policy information shall be retrieved.',
          ),
      }),
    },
    async function getExtendedProducerResponsibilityPolicies({
      filter,
      marketplaceId,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${METADATA_API_PATH}/marketplace/${encodeURIComponent(marketplaceId)}/get_extended_producer_responsibility_policies`,
        tokenKind: 'application',
        query: { filter },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/metadata/resources/marketplace/methods/getHazardousMaterialsLabels */
  server.registerTool(
    'ebay_get_hazardous_materials_labels',
    {
      description:
        'This method returns hazardous materials label information for the specified eBay marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string()
          .min(1)
          .describe(
            'This path parameter specifies the eBay marketplace for which hazardous materials label information shall be retrieved.',
          ),
      }),
    },
    async function getHazardousMaterialsLabels({ marketplaceId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${METADATA_API_PATH}/marketplace/${encodeURIComponent(marketplaceId)}/get_hazardous_materials_labels`,
        tokenKind: 'application',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/metadata/resources/marketplace/methods/getItemConditionPolicies */
  server.registerTool(
    'ebay_get_item_condition_policies',
    {
      description:
        'This method returns item condition metadata on one, multiple, or all eBay categories on an eBay marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: string()
          .optional()
          .describe(
            'This query parameter limits the response by returning policy information for only the selected sections of the category tree.',
          ),
        marketplaceId: marketplaceIdField,
      }),
    },
    async function getItemConditionPolicies({ filter, marketplaceId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${METADATA_API_PATH}/marketplace/${encodeURIComponent(marketplaceId)}/get_item_condition_policies`,
        tokenKind: 'user',
        query: { filter },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/metadata/resources/marketplace/methods/getListingStructurePolicies */
  server.registerTool(
    'ebay_get_listing_structure_policies',
    {
      description:
        'This method returns the eBay policies that define the allowed listing structures for the categories of a specific marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: string()
          .optional()
          .describe(
            'This query parameter limits the response by returning policy information for only the selected sections of the category tree.',
          ),
        marketplaceId: marketplaceIdField,
      }),
    },
    async function getListingStructurePolicies({ filter, marketplaceId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${METADATA_API_PATH}/marketplace/${encodeURIComponent(marketplaceId)}/get_listing_structure_policies`,
        tokenKind: 'application',
        query: { filter },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/metadata/resources/marketplace/methods/getListingTypePolicies */
  server.registerTool(
    'ebay_get_listing_type_policies',
    {
      description:
        'This method returns eBay listing type policy metadata for all leaf categories on the specified marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: filterField,
        marketplaceId: marketplaceIdField,
      }),
    },
    async function getListingTypePolicies({ filter, marketplaceId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${METADATA_API_PATH}/marketplace/${encodeURIComponent(marketplaceId)}/get_listing_type_policies`,
        tokenKind: 'application',
        query: { filter },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/metadata/resources/marketplace/methods/getMotorsListingPolicies */
  server.registerTool(
    'ebay_get_motors_listing_policies',
    {
      description:
        'This method returns eBay Motors policy metadata for all leaf categories on the specified marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: filterField,
        marketplaceId: marketplaceIdField,
      }),
    },
    async function getMotorsListingPolicies({ filter, marketplaceId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${METADATA_API_PATH}/marketplace/${encodeURIComponent(marketplaceId)}/get_motors_listing_policies`,
        tokenKind: 'application',
        query: { filter },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/metadata/resources/marketplace/methods/getNegotiatedPricePolicies */
  server.registerTool(
    'ebay_get_negotiated_price_policies',
    {
      description:
        'This method returns the eBay policies that define the supported negotiated price features (like "best offer") for the categories of a specific marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: string()
          .optional()
          .describe(
            'This query parameter limits the response by returning policy information for only the selected sections of the category tree.',
          ),
        marketplaceId: marketplaceIdField,
      }),
    },
    async function getNegotiatedPricePolicies({ filter, marketplaceId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${METADATA_API_PATH}/marketplace/${encodeURIComponent(marketplaceId)}/get_negotiated_price_policies`,
        tokenKind: 'application',
        query: { filter },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/metadata/resources/marketplace/methods/getProductSafetyLabels */
  server.registerTool(
    'ebay_get_product_safety_labels',
    {
      description:
        'This method returns product safety label information for the specified eBay marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({ marketplaceId: marketplaceIdField }),
    },
    async function getProductSafetyLabels({ marketplaceId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${METADATA_API_PATH}/marketplace/${encodeURIComponent(marketplaceId)}/get_product_safety_labels`,
        tokenKind: 'application',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/metadata/resources/marketplace/methods/getRegulatoryPolicies */
  server.registerTool(
    'ebay_get_regulatory_policies',
    {
      description:
        'This method returns regulatory policies for one, multiple, or all eBay categories in an eBay marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: string()
          .optional()
          .describe(
            'A query parameter that can be used to limit the response by returning policy information for only the selected sections of the category tree.',
          ),
        marketplaceId: string()
          .min(1)
          .describe(
            'This path parameter specifies the eBay marketplace for which policy information shall be retrieved.',
          ),
      }),
    },
    async function getRegulatoryPolicies({ filter, marketplaceId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${METADATA_API_PATH}/marketplace/${encodeURIComponent(marketplaceId)}/get_regulatory_policies`,
        tokenKind: 'application',
        query: { filter },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/metadata/resources/marketplace/methods/getReturnPolicies */
  server.registerTool(
    'ebay_metadata_get_return_policies',
    {
      description:
        'This method returns the eBay policies that define whether or not you must include a return policy for the items you list in the categories of a specific marketplace, plus the guidelines for creating domestic and…',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: string()
          .optional()
          .describe(
            'This query parameter limits the response by returning policy information for only the selected sections of the category tree.',
          ),
        marketplaceId: marketplaceIdField,
      }),
    },
    async function getReturnPolicies({ filter, marketplaceId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${METADATA_API_PATH}/marketplace/${encodeURIComponent(marketplaceId)}/get_return_policies`,
        tokenKind: 'application',
        query: { filter },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/metadata/resources/marketplace/methods/getShippingPolicies */
  server.registerTool(
    'ebay_get_shipping_policies',
    {
      description:
        'This method returns eBay shipping policy metadata for all leaf categories on the specified marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: filterField,
        marketplaceId: marketplaceIdField,
      }),
    },
    async function getShippingPolicies({ filter, marketplaceId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${METADATA_API_PATH}/marketplace/${encodeURIComponent(marketplaceId)}/get_shipping_policies`,
        tokenKind: 'application',
        query: { filter },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/metadata/resources/marketplace/methods/getSiteVisibilityPolicies */
  server.registerTool(
    'ebay_get_site_visibility_policies',
    {
      description:
        'This method returns eBay international site visibility policy metadata for all leaf categories on the specified marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: filterField,
        marketplaceId: marketplaceIdField,
      }),
    },
    async function getSiteVisibilityPolicies({ filter, marketplaceId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${METADATA_API_PATH}/marketplace/${encodeURIComponent(marketplaceId)}/get_site_visibility_policies`,
        tokenKind: 'application',
        query: { filter },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerCompatibilitiesTools(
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerShippingMarketplaceTools(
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerCountryTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/sell/metadata/resources/country/methods/getSalesTaxJurisdictions */
  server.registerTool(
    'ebay_get_sales_tax_jurisdictions',
    {
      description:
        'This method retrieves all sales-tax jurisdictions for the country specified in the countryCode path parameter.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        countryCode: string()
          .min(1)
          .describe(
            'This path parameter specifies the two-letter ISO 3166 country code for the country whose jurisdictions you want to retrieve.',
          ),
      }),
    },
    async function getSalesTaxJurisdictions({ countryCode }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${METADATA_API_PATH}/country/${encodeURIComponent(countryCode)}/sales_tax_jurisdiction`,
        tokenKind: 'application',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

export function registerSellMetadataTools(
  server: McpServer,
  client: EbayClient,
): void {
  registerMarketplaceTools(server, client);
  registerCompatibilitiesTools(server, client);
  registerShippingMarketplaceTools(server, client);
  registerCountryTools(server, client);
}
