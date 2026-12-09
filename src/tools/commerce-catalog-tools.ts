import type { McpServer } from '@modelcontextprotocol/server';
import { object, string } from 'zod';

import type { EbayClient } from '../ebay/ebay-client.js';

const CATALOG_API_PATH = '/commerce/catalog/v1_beta';

export function registerCommerceCatalogTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/commerce/catalog/resources/product/methods/getProduct */
  server.registerTool(
    'ebay_get_product',
    {
      description:
        'This method retrieves details of the catalog product identified by the eBay product identifier (ePID). It returns a product, not a listing; use ebay_get_item for a listing.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        epid: string()
          .min(1)
          .describe(
            'The eBay product identifier (ePID) of the product being requested.',
          ),
      }),
    },
    async function getProduct({ epid }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${CATALOG_API_PATH}/product/${encodeURIComponent(epid)}`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/catalog/resources/product_summary/methods/search */
  server.registerTool(
    'ebay_catalog_search',
    {
      description:
        'This method searches the eBay product catalog by keyword, GTIN or MPN and returns product summaries with their ePID. It finds products, not listings or sales; use ebay_search for items for sale.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        aspectFilter: string()
          .optional()
          .describe(
            'An eBay category and one or more aspects of that category, with the values that can be used to narrow down the collection of products returned by this call.',
          ),
        categoryIds: string()
          .optional()
          .describe(
            'One or more comma-separated category identifiers for narrowing down the collection of products returned by this call.',
          ),
        fieldgroups: string()
          .optional()
          .describe('The type of information to return in the response.'),
        gtin: string()
          .optional()
          .describe(
            'A string consisting of one or more comma-separated Global Trade Item Numbers (GTINs) that identify products to search for.',
          ),
        limit: string()
          .optional()
          .describe('The number of product summaries to return.'),
        mpn: string()
          .optional()
          .describe(
            'A string consisting of one or more comma-separated Manufacturer Part Numbers (MPNs) that identify products to search for.',
          ),
        offset: string()
          .optional()
          .describe('eBay reserves this for future use; leave it out.'),
        q: string()
          .optional()
          .describe(
            'A string consisting of one or more keywords to use to search for products in the eBay catalog.',
          ),
      }),
    },
    async function searchCatalog({
      aspectFilter,
      categoryIds,
      fieldgroups,
      gtin,
      limit,
      mpn,
      offset,
      q,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${CATALOG_API_PATH}/product_summary/search`,
        tokenKind: 'user',
        query: {
          aspect_filter: aspectFilter,
          category_ids: categoryIds,
          fieldgroups,
          gtin,
          limit,
          mpn,
          offset,
          q,
        },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}
