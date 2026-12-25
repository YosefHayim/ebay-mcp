import type { McpServer } from '@modelcontextprotocol/server';
import { array, looseObject, object, string } from 'zod';

import type { EbayClient } from '../ebay/ebay-client.js';

/** @see https://developer.ebay.com/develop/api/sell/inventory_mapping allows 10 products in one call. */
const MOST_PRODUCTS_PER_CALL = 10;

const START_PREVIEWS_MUTATION = `
mutation StartListingPreviewsCreation($input: StartListingPreviewsCreationInput!) {
  startListingPreviewsCreation(input: $input) {
    errors { errorDescription }
    listingPreviewsCreationTask { id }
  }
}`;

const PRODUCT_FIELDS =
  'title images sku category aspects { name values } externalProductIdentifier { productId productType }';

const PREVIEWS_QUERY = `
query ListingPreviewsCreationTaskById($input: ListingPreviewsCreationTaskByIdInput!) {
  listingPreviewsCreationTaskById(input: $input) {
    requestedId
    listingPreviewsCreationTask {
      id
      result {
        completionStatus
        listingPreviews {
          mappingReferenceId
          title
          description
          images
          sku
          category { categoryId name }
          aspects { name values { value confidence } }
          product { productId title }
        }
        unmappedProducts { ${PRODUCT_FIELDS} }
        unprocessedProducts { ${PRODUCT_FIELDS} }
        invalidProducts { description clientProvidedProductDetails { ${PRODUCT_FIELDS} } }
      }
    }
  }
}`;

export function registerSellInventoryMappingTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/develop/api/sell/inventory_mapping#sell-inventory_mapping-mutation-startlistingpreviewscreation */
  server.registerTool(
    'ebay_start_listing_previews',
    {
      description:
        'Asks eBay to suggest a title, category and item specifics from a photo or a title. Returns a task id for ebay_get_listing_previews. Nothing is listed. Works for the US marketplace only.',
      annotations: { readOnlyHint: false, destructiveHint: false },
      inputSchema: object({
        externalProducts: array(looseObject({}))
          .min(1)
          .max(MOST_PRODUCTS_PER_CALL)
          .describe(
            'One object per item. Give images alone, title alone, title with images, title with aspects, or title with externalProductIdentifierInput. Example: {"images": ["https://i.ebayimg.com/..."], "title": "Seiko 5 watch", "aspects": [{"name": "Color", "values": ["Blue"]}], "externalProductIdentifierInput": {"productId": "4954628232", "productType": "UPC"}}. images are web addresses, such as the imageUrl from ebay_get_image.',
          ),
      }),
    },
    async function startListingPreviews({ externalProducts }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'startListingPreviewsCreation',
        query: START_PREVIEWS_MUTATION,
        input: { externalProducts },
      });

      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/inventory_mapping#sell-inventory_mapping-query-listingpreviewscreationtaskbyid */
  server.registerTool(
    'ebay_get_listing_previews',
    {
      description:
        'Gets the suggestions ebay_start_listing_previews asked for. While listingPreviewsCreationTask or its result is null eBay is still working, which can take up to 10 minutes, so wait about 30 seconds between calls. eBay is less sure of an aspect value marked HINT than of one marked PREFILL. Items eBay could not match are in unmappedProducts, unprocessedProducts or invalidProducts.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        taskId: string()
          .min(1)
          .describe('The task id from ebay_start_listing_previews.'),
      }),
    },
    async function getListingPreviews({ taskId }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'listingPreviewsCreationTaskById',
        query: PREVIEWS_QUERY,
        input: { id: taskId },
      });

      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}
