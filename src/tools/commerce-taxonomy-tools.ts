import type { McpServer } from '@modelcontextprotocol/server';
import { object, string } from 'zod';

import type { EbayClient } from '../ebay/ebay-client.js';

const TAXONOMY_API_PATH = '/commerce/taxonomy/v1';
const categoryTreeIdField = string()
  .min(1)
  .describe(
    'The unique identifier of the eBay category tree. The category tree ID for an eBay marketplace can be retrieved using the getDefaultCategoryTreeId method.',
  );

export function registerCommerceTaxonomyTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/commerce/taxonomy/resources/category_tree/methods/fetchItemAspects */
  server.registerTool(
    'ebay_fetch_item_aspects',
    {
      description:
        'This method returns a complete list of aspects for all of the leaf categories that belong to an eBay marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({ categoryTreeId: categoryTreeIdField }),
    },
    async function fetchItemAspects({ categoryTreeId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${TAXONOMY_API_PATH}/category_tree/${encodeURIComponent(categoryTreeId)}/fetch_item_aspects`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/taxonomy/resources/category_tree/methods/getDefaultCategoryTreeId */
  server.registerTool(
    'ebay_get_default_category_tree_id',
    {
      description:
        'A given eBay marketplace might use multiple category trees, but one of those trees is considered to be the default for that marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string().describe(
          'The unique identifier of the eBay marketplace for which the category tree ID is requested.',
        ),
      }),
    },
    async function getDefaultCategoryTreeId({ marketplaceId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${TAXONOMY_API_PATH}/get_default_category_tree_id`,
        tokenKind: 'application',
        query: { marketplace_id: marketplaceId },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/taxonomy/resources/category_tree/methods/getCategoryTree */
  server.registerTool(
    'ebay_get_category_tree',
    {
      description:
        'This method retrieves the complete category tree that is identified by the category_tree_id parameter.',
      annotations: { readOnlyHint: true },
      inputSchema: object({ categoryTreeId: categoryTreeIdField }),
    },
    async function getCategoryTree({ categoryTreeId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${TAXONOMY_API_PATH}/category_tree/${encodeURIComponent(categoryTreeId)}`,
        tokenKind: 'application',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/taxonomy/resources/category_tree/methods/getCategorySubtree */
  server.registerTool(
    'ebay_get_category_subtree',
    {
      description:
        'This call retrieves the details of all nodes of the category tree hierarchy (the subtree) below a specified category of a category tree.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        categoryId: string().describe(
          'The unique identifier of the category at the top of the subtree being requested.',
        ),
        categoryTreeId: categoryTreeIdField,
      }),
    },
    async function getCategorySubtree({ categoryId, categoryTreeId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${TAXONOMY_API_PATH}/category_tree/${encodeURIComponent(categoryTreeId)}/get_category_subtree`,
        tokenKind: 'application',
        query: { category_id: categoryId },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/taxonomy/resources/category_tree/methods/getCategorySuggestions */
  server.registerTool(
    'ebay_get_category_suggestions',
    {
      description:
        'This call returns an array of category tree leaf nodes in the specified category tree that are considered by eBay to most closely correspond to the query string q.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        categoryTreeId: categoryTreeIdField,
        q: string().describe(
          'A quoted string that describes or characterizes the item being offered for sale.',
        ),
      }),
    },
    async function getCategorySuggestions({ categoryTreeId, q }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${TAXONOMY_API_PATH}/category_tree/${encodeURIComponent(categoryTreeId)}/get_category_suggestions`,
        tokenKind: 'application',
        query: { q },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/taxonomy/resources/category_tree/methods/getItemAspectsForCategory */
  server.registerTool(
    'ebay_get_item_aspects_for_category',
    {
      description:
        'This call returns a list of aspects that are appropriate or necessary for accurately describing items in the specified leaf category.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        categoryId: string().describe(
          'The unique identifier of the leaf category for which aspects are being requested.',
        ),
        categoryTreeId: categoryTreeIdField,
      }),
    },
    async function getItemAspectsForCategory({ categoryId, categoryTreeId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${TAXONOMY_API_PATH}/category_tree/${encodeURIComponent(categoryTreeId)}/get_item_aspects_for_category`,
        tokenKind: 'user',
        query: { category_id: categoryId },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/taxonomy/resources/category_tree/methods/getCompatibilityProperties */
  server.registerTool(
    'ebay_get_compatibility_properties',
    {
      description:
        'This call retrieves the compatible vehicle aspects that are used to define a motor vehicle that is compatible with a motor vehicle part or accessory.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        categoryTreeId: string()
          .min(1)
          .describe(
            'This is the unique identifier of category tree. The following is the list of category_tree_id values and the eBay marketplaces that they represent.',
          ),
        categoryId: string().describe(
          'The unique identifier of an eBay category.',
        ),
      }),
    },
    async function getCompatibilityProperties({ categoryTreeId, categoryId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${TAXONOMY_API_PATH}/category_tree/${encodeURIComponent(categoryTreeId)}/get_compatibility_properties`,
        tokenKind: 'application',
        query: { category_id: categoryId },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/taxonomy/resources/category_tree/methods/getCompatibilityPropertyValues */
  server.registerTool(
    'ebay_taxonomy_get_compatibility_property_values',
    {
      description:
        'This call retrieves applicable compatible vehicle property values based on the specified eBay marketplace, specified eBay category, and filters used in the request.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        categoryTreeId: string()
          .min(1)
          .describe(
            'This is the unique identifier of the category tree. The following is the list of category_tree_id values and the eBay marketplaces that they represent.',
          ),
        compatibilityProperty: string().describe(
          'One compatible vehicle property applicable to the specified eBay marketplace and eBay category is specified in this required filter.',
        ),
        categoryId: string().describe(
          'The unique identifier of an eBay category.',
        ),
        filter: string()
          .optional()
          .describe(
            'One or more compatible vehicle property name/value pairs are passed in through this query parameter.',
          ),
      }),
    },
    async function getCompatibilityPropertyValues({
      categoryTreeId,
      compatibilityProperty,
      categoryId,
      filter,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${TAXONOMY_API_PATH}/category_tree/${encodeURIComponent(categoryTreeId)}/get_compatibility_property_values`,
        tokenKind: 'application',
        query: {
          compatibility_property: compatibilityProperty,
          category_id: categoryId,
          filter,
        },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/taxonomy/resources/category_tree/methods/getExpiredCategories */
  server.registerTool(
    'ebay_get_expired_categories',
    {
      description:
        'This method retrieves the mappings of expired leaf categories in the specified category tree to their corresponding active leaf categories.',
      annotations: { readOnlyHint: true },
      inputSchema: object({ categoryTreeId: categoryTreeIdField }),
    },
    async function getExpiredCategories({ categoryTreeId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${TAXONOMY_API_PATH}/category_tree/${encodeURIComponent(categoryTreeId)}/get_expired_categories`,
        tokenKind: 'application',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}
