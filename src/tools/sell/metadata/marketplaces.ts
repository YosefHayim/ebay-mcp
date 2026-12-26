import type { McpServer } from '@modelcontextprotocol/server';
import { object, string } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { METADATA_API_PATH } from './request-parts.js';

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

export function registerMarketplaceTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/metadata/resources/marketplace/methods/getMinimumListingPricePolicies */
  server.registerTool(
    'ebay_get_minimum_listing_price_policies',
    {
      description:
        'Returns the lowest prices a marketplace allows: the auction start price, the fixed price, and how far Buy It Now must be above the auction start price.',
      annotations: { readOnlyHint: true },
      inputSchema: object({ marketplaceId: marketplaceIdField }),
    },
    async function getMinimumListingPricePolicies({ marketplaceId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${METADATA_API_PATH}/marketplace/${encodeURIComponent(marketplaceId)}/get_minimum_listing_price_policies`,
        tokenKind: 'application',
      });
      return createToolReply(ebayReply);
    },
  );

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
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
    },
  );
}

export function registerCountryTools(
  server: McpServer,
  client: EbayClient,
): void {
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
      return createToolReply(ebayReply);
    },
  );
}
