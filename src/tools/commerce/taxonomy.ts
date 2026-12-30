import type { McpServer } from '@modelcontextprotocol/server';
import { object, string } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';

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
        'Returns the aspects of every leaf category in a category tree as a gzipped file that can exceed 100 MB. For one category use ebay_get_item_aspects_for_category.',
      annotations: { readOnlyHint: true },
      inputSchema: object({ categoryTreeId: categoryTreeIdField }),
    },
    async function fetchItemAspects({ categoryTreeId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${TAXONOMY_API_PATH}/category_tree/${encodeURIComponent(categoryTreeId)}/fetch_item_aspects`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/taxonomy/resources/category_tree/methods/getDefaultCategoryTreeId */
  server.registerTool(
    'ebay_get_default_category_tree_id',
    {
      description:
        'Returns the category tree ID and version of an eBay marketplace. The other category tools need this ID first.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string()
          .min(1)
          .describe(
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
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/taxonomy/resources/category_tree/methods/getCategoryTree */
  server.registerTool(
    'ebay_get_category_tree',
    {
      description:
        "Returns a marketplace's whole category tree, which can be very large. For one branch use ebay_get_category_subtree.",
      annotations: { readOnlyHint: true },
      inputSchema: object({ categoryTreeId: categoryTreeIdField }),
    },
    async function getCategoryTree({ categoryTreeId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${TAXONOMY_API_PATH}/category_tree/${encodeURIComponent(categoryTreeId)}`,
        tokenKind: 'application',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/taxonomy/resources/category_tree/methods/getCategorySubtree */
  server.registerTool(
    'ebay_get_category_subtree',
    {
      description: 'Returns one category and all categories below it.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        categoryId: string()
          .min(1)
          .describe(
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
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/taxonomy/resources/category_tree/methods/getCategorySuggestions */
  server.registerTool(
    'ebay_get_category_suggestions',
    {
      description:
        'Suggests leaf categories for an item description, most relevant first. Does not work in the Sandbox.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        categoryTreeId: categoryTreeIdField,
        q: string()
          .min(1)
          .describe(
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
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/taxonomy/resources/category_tree/methods/getItemAspectsForCategory */
  server.registerTool(
    'ebay_get_item_aspects_for_category',
    {
      description:
        'Returns the item aspects (such as color) that a leaf category requires or recommends for a listing.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        categoryId: string()
          .min(1)
          .describe(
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
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/taxonomy/resources/category_tree/methods/getCompatibilityProperties */
  server.registerTool(
    'ebay_get_compatibility_properties',
    {
      description:
        'Returns the vehicle properties, such as Make, Model and Year, that describe which vehicles a part fits in a category.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        categoryTreeId: string()
          .min(1)
          .describe(
            'The category tree of a marketplace with car, truck or motorcycle parts: 0 US, 100 eBay Motors US, 2 Canada, 3 UK, 77 Germany, 15 Australia, 71 France, 101 Italy, 186 Spain.',
          ),
        categoryId: string()
          .min(1)
          .describe('The unique identifier of an eBay category.'),
      }),
    },
    async function getCompatibilityProperties({ categoryTreeId, categoryId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${TAXONOMY_API_PATH}/category_tree/${encodeURIComponent(categoryTreeId)}/get_compatibility_properties`,
        tokenKind: 'application',
        query: { category_id: categoryId },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/taxonomy/resources/category_tree/methods/getCompatibilityPropertyValues */
  server.registerTool(
    'ebay_taxonomy_get_compatibility_property_values',
    {
      description:
        'Returns the possible values of one vehicle property, such as all trims, for a parts category.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        categoryTreeId: string()
          .min(1)
          .describe(
            'The category tree of a marketplace with car, truck or motorcycle parts: 0 US, 100 eBay Motors US, 2 Canada, 3 UK, 77 Germany, 15 Australia, 71 France, 101 Italy, 186 Spain.',
          ),
        compatibilityProperty: string()
          .min(1)
          .describe(
            'One compatible vehicle property applicable to the specified eBay marketplace and eBay category is specified in this required filter.',
          ),
        categoryId: string()
          .min(1)
          .describe('The unique identifier of an eBay category.'),
        filter: string()
          .optional()
          .describe(
            'Narrows the values by vehicle properties as name:value pairs joined by commas, such as Year:2018,Make:Toyota,Model:Camry. Put a backslash before a comma inside a value.',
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
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/taxonomy/resources/category_tree/methods/getExpiredCategories */
  server.registerTool(
    'ebay_get_expired_categories',
    {
      description:
        'Maps expired leaf categories to the active ones that replaced them. Expired categories with no replacement are not listed.',
      annotations: { readOnlyHint: true },
      inputSchema: object({ categoryTreeId: categoryTreeIdField }),
    },
    async function getExpiredCategories({ categoryTreeId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${TAXONOMY_API_PATH}/category_tree/${encodeURIComponent(categoryTreeId)}/get_expired_categories`,
        tokenKind: 'application',
      });
      return createToolReply(ebayReply);
    },
  );
}
