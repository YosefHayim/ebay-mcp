import type { McpServer } from '@modelcontextprotocol/server';
import { object, string } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { METADATA_API_PATH } from './api-path.js';

const leafCategoryFilterField = string()
  .optional()
  .describe(
    'Leaf category IDs, up to 50, separated by a pipe: categoryIds:{3767|171784}. Left out, returns all leaf categories.',
  );

const categoryFilterField = string()
  .optional()
  .describe(
    'Category IDs, up to 50, separated by a pipe: categoryIds:{3767|171784}. Leaf categories below them are included. Left out, returns every category, which can be a very large reply.',
  );

const marketplaceIdField = string()
  .min(1)
  .describe('The eBay marketplace to get the rules of, such as EBAY_US.');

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
        'Returns which categories of a marketplace support parts compatibility, and its rules. For US motors use EBAY_MOTORS_US.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: string()
          .optional()
          .describe(
            'Category IDs, up to 50, separated by a pipe: categoryIds:{183521|183523|183524}. Left out, returns all supporting categories.',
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
        'Returns general listing rules for each leaf category of a marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: leafCategoryFilterField,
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
        'Returns classified ad rules for each leaf category of a marketplace. Does not cover US eBay Motors: use ebay_get_motors_listing_policies.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: leafCategoryFilterField,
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
        'Returns the default currency of a marketplace, the one to price listings in.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string()
          .min(1)
          .describe('The marketplace ID, such as EBAY_US.'),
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
        'Returns Extended Producer Responsibility rules by category for a marketplace. They apply to only a few categories.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: string()
          .optional()
          .describe(
            'Category IDs, up to 50, separated by a pipe: categoryIds:{100|101|102}. Child categories are included. Left out, returns every applicable category.',
          ),
        marketplaceId: string()
          .min(1)
          .describe('The marketplace ID, such as EBAY_US.'),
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
        'Lists the hazardous materials signal words, statements and pictograms, with their IDs, to use in listings on a marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string()
          .min(1)
          .describe('The marketplace ID, such as EBAY_US.'),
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
        'Returns which item conditions and condition descriptors each category allows, and whether a condition is required.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: categoryFilterField,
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
        'Returns which categories of a marketplace allow listings with variations.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: categoryFilterField,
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
        'Returns listing type rules for each leaf category of a marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: leafCategoryFilterField,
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
        'Returns eBay Motors listing rules for each leaf category. For US motors categories use EBAY_MOTORS_US.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: leafCategoryFilterField,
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
        'Returns which categories of a marketplace support negotiated prices, such as Best Offer.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: categoryFilterField,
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
        'Lists the product safety statements and pictograms, with their IDs, to use in listings on a marketplace.',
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
        'Returns the regulatory rules of each category on a marketplace, such as whether product safety labels are required.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: string()
          .optional()
          .describe(
            'Category IDs, up to 50, separated by a pipe: categoryIds:{100|101|102}. Left out, returns every listing category.',
          ),
        marketplaceId: string()
          .min(1)
          .describe('The marketplace ID, such as EBAY_US.'),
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
        'Returns, for each category of a marketplace, whether a listing needs a return policy and what it may say for domestic and international returns. Without a filter the reply holds every category and is very large.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: categoryFilterField,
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
        'Returns shipping rules for each leaf category of a marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: leafCategoryFilterField,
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
        'Returns international site visibility rules for each leaf category of a marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        filter: leafCategoryFilterField,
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
        'Lists the sales tax jurisdictions of the US or Canada, for which a seller can set up tax tables.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        countryCode: string()
          .min(1)
          .describe('US or CA, the only supported values.'),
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
