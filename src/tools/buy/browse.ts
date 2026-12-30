import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string, int } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';
import { BUY_ITEM_BULK_SCOPE } from '../../ebay/sign-in/oauth-scopes.js';

const BROWSE_API_PATH = '/buy/browse/v1';

const quantityForShippingEstimateField = string()
  .optional()
  .describe('How many items to estimate the shipping cost for.');

export function registerBuyBrowseTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/buy/browse/resources/item_summary/methods/search */
  server.registerTool(
    'ebay_search',
    {
      description:
        'Searches active listings across all of eBay, not only your own, and returns item summaries.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        aspectFilter: string()
          .optional()
          .describe(
            'Item aspects to match, such as categoryId:15724,Color:{Red}. Set the same category in categoryIds.',
          ),
        autoCorrect: string()
          .optional()
          .describe('Send KEYWORD to auto correct the keywords.'),
        categoryIds: string()
          .optional()
          .describe(
            'The category ID is used to limit the results that are returned. One category ID or a comma separated list of IDs.',
          ),
        charityIds: string()
          .optional()
          .describe(
            'The charity ID filters results to return only those items associated with the specified charity.',
          ),
        compatibilityFilter: string()
          .optional()
          .describe(
            'Vehicle attributes the item must fit, such as Year:2018;Make:Honda. Cars, trucks and motorcycles only.',
          ),
        epid: string()
          .optional()
          .describe(
            'The ePID is the eBay product identifier of a product from the eBay product catalog.',
          ),
        fieldgroups: string()
          .optional()
          .describe(
            'A comma-separated list of values that controls what is returned in the response, such as MATCHING_ITEMS (the default), ASPECT_REFINEMENTS or EXTENDED.',
          ),
        filter: string()
          .optional()
          .describe(
            'Filters that narrow the results, comma separated, such as price:[10..50],priceCurrency:USD,conditions:{NEW}.',
          ),
        gtin: string()
          .optional()
          .describe(
            "The product's Global Trade Item Number: a UPC, EAN or ISBN.",
          ),
        limit: int()
          .min(1)
          .max(200)
          .optional()
          .describe(
            'The number of items from the result set returned in a single page, from 1 to 200.',
          ),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'Specifies the number of items to skip in the result set. It must be zero or a multiple of limit.',
          ),
        q: string()
          .optional()
          .describe(
            'A string consisting of one or more keywords used to search for items on eBay.',
          ),
        sort: string()
          .optional()
          .describe(
            'Sort by price (lowest first), -price (highest first), distance, newlyListed or endingSoonest. Leave it out for best match.',
          ),
      }),
    },
    async function search({
      aspectFilter,
      autoCorrect,
      categoryIds,
      charityIds,
      compatibilityFilter,
      epid,
      fieldgroups,
      filter,
      gtin,
      limit,
      offset,
      q,
      sort,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${BROWSE_API_PATH}/item_summary/search`,
        tokenKind: 'application',
        takesBuyerLocation: true,
        query: {
          aspect_filter: aspectFilter,
          auto_correct: autoCorrect,
          category_ids: categoryIds,
          charity_ids: charityIds,
          compatibility_filter: compatibilityFilter,
          epid,
          fieldgroups,
          filter,
          gtin,
          limit,
          offset,
          q,
          sort,
        },
      });
      return createToolReply(ebayReply);
    },
  );

  // A POST that only searches; it changes nothing on eBay, so it is a read tool.
  /** @see https://developer.ebay.com/api-docs/buy/browse/resources/item_summary/methods/searchByImage */
  server.registerTool(
    'ebay_search_by_image',
    {
      description:
        'Searches eBay listings that match a picture and returns item summaries.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        aspectFilter: string()
          .optional()
          .describe(
            'Item aspects to match. Set the same category in categoryIds.',
          ),
        categoryIds: string()
          .optional()
          .describe(
            'The category ID is used to limit the results that are returned. One category ID or a comma separated list of IDs.',
          ),
        charityIds: string()
          .optional()
          .describe(
            'The charity ID filters results to return only those items associated with the specified charity.',
          ),
        fieldgroups: string()
          .optional()
          .describe(
            'A comma-separated list of values that controls what is returned in the response.',
          ),
        filter: string()
          .optional()
          .describe('Field filters that narrow the results.'),
        limit: int()
          .min(1)
          .max(200)
          .optional()
          .describe(
            'The number of items from the result set returned in a single page, from 1 to 200.',
          ),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'Specifies the number of items to skip in the result set. It must be zero or a multiple of limit.',
          ),
        searchByImageRequest: looseObject({}).describe(
          'eBay SearchByImageRequest, such as {"image": "<Base64 string of the image>"}.',
        ),
      }),
    },
    async function searchByImage({
      aspectFilter,
      categoryIds,
      charityIds,
      fieldgroups,
      filter,
      limit,
      offset,
      searchByImageRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${BROWSE_API_PATH}/item_summary/search_by_image`,
        tokenKind: 'application',
        takesBuyerLocation: true,
        query: {
          aspect_filter: aspectFilter,
          category_ids: categoryIds,
          charity_ids: charityIds,
          fieldgroups,
          filter,
          limit,
          offset,
        },
        document: searchByImageRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/browse/resources/item/methods/getItem */
  server.registerTool(
    'ebay_get_item',
    {
      description:
        "Returns one listing's full details: price, aspects, condition, returns, seller score, shipping costs and delivery estimate.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        itemId: string()
          .min(1)
          .describe(
            'The unique RESTful identifier of the item, such as v1|110587051479|0, as returned by ebay_search.',
          ),
        fieldgroups: string()
          .optional()
          .describe(
            'What to return: PRODUCT, ADDITIONAL_SELLER_DETAILS, CHARITY_DETAILS, or COMPACT alone for a short reply. Leave it out for all the details.',
          ),
        quantityForShippingEstimate: quantityForShippingEstimateField,
      }),
    },
    async function getItem({
      itemId,
      fieldgroups,
      quantityForShippingEstimate,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${BROWSE_API_PATH}/item/${encodeURIComponent(itemId)}`,
        tokenKind: 'application',
        takesBuyerLocation: true,
        query: {
          fieldgroups,
          quantity_for_shipping_estimate: quantityForShippingEstimate,
        },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/browse/resources/item/methods/getItems */
  server.registerTool(
    'ebay_get_items',
    {
      description:
        'Returns details of up to 20 listings or 10 item groups. For one listing use ebay_get_item. Limited Release: the app needs the buy.item.bulk scope.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        itemIds: string()
          .optional()
          .describe(
            'A comma separated list of up to 20 RESTful item IDs, such as v1|110587051479|0. Use itemIds or itemGroupIds, not both.',
          ),
        itemGroupIds: string()
          .optional()
          .describe(
            'A comma separated list of up to 10 item group IDs. Use itemIds or itemGroupIds, not both.',
          ),
        quantityForShippingEstimate: quantityForShippingEstimateField,
      }),
    },
    async function getItems({
      itemIds,
      itemGroupIds,
      quantityForShippingEstimate,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${BROWSE_API_PATH}/item/`,
        tokenKind: 'application',
        applicationScope: BUY_ITEM_BULK_SCOPE,
        query: {
          item_ids: itemIds,
          item_group_ids: itemGroupIds,
          quantity_for_shipping_estimate: quantityForShippingEstimate,
        },
        takesBuyerLocation: true,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/browse/resources/item/methods/getItemByLegacyId */
  server.registerTool(
    'ebay_get_item_by_legacy_id',
    {
      description:
        'Returns the same details as ebay_get_item, looked up by the item number shown on eBay and returned by the Trading tools.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        legacyItemId: string()
          .min(1)
          .describe(
            'The unique identifier that specifies the item being retrieved, such as 110587051479.',
          ),
        legacyVariationId: string()
          .optional()
          .describe(
            'The legacy item ID of a specific item in a multi-variation listing.',
          ),
        legacyVariationSku: string()
          .optional()
          .describe('The legacy SKU of an item in a multi-variation listing.'),
        fieldgroups: string()
          .optional()
          .describe(
            'What to return: PRODUCT, ADDITIONAL_SELLER_DETAILS or CHARITY_DETAILS. Leave it out for all the details.',
          ),
        quantityForShippingEstimate: quantityForShippingEstimateField,
      }),
    },
    async function getItemByLegacyId({
      legacyItemId,
      legacyVariationId,
      legacyVariationSku,
      fieldgroups,
      quantityForShippingEstimate,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${BROWSE_API_PATH}/item/get_item_by_legacy_id`,
        tokenKind: 'application',
        takesBuyerLocation: true,
        query: {
          legacy_item_id: legacyItemId,
          legacy_variation_id: legacyVariationId,
          legacy_variation_sku: legacyVariationSku,
          fieldgroups,
          quantity_for_shipping_estimate: quantityForShippingEstimate,
        },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/browse/resources/item/methods/getItemsByItemGroup */
  server.registerTool(
    'ebay_get_items_by_item_group',
    {
      description:
        'Returns each item of an item group, such as every color and size of one listing.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        itemGroupId: string()
          .min(1)
          .describe(
            'The unique identifier of an item group, returned in the itemGroupHref field of ebay_search and ebay_get_item.',
          ),
        fieldgroups: string()
          .optional()
          .describe(
            'What to return: ADDITIONAL_SELLER_DETAILS or CHARITY_DETAILS. Leave it out for all the details.',
          ),
        quantityForShippingEstimate: quantityForShippingEstimateField,
      }),
    },
    async function getItemsByItemGroup({
      itemGroupId,
      fieldgroups,
      quantityForShippingEstimate,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${BROWSE_API_PATH}/item/get_items_by_item_group`,
        tokenKind: 'application',
        takesBuyerLocation: true,
        query: {
          item_group_id: itemGroupId,
          fieldgroups,
          quantity_for_shipping_estimate: quantityForShippingEstimate,
        },
      });
      return createToolReply(ebayReply);
    },
  );

  // A POST that only checks; it changes nothing on eBay, so it is a read tool.
  /** @see https://developer.ebay.com/api-docs/buy/browse/resources/item/methods/checkCompatibility */
  server.registerTool(
    'ebay_check_compatibility',
    {
      description:
        'Checks whether a listed item fits a given vehicle. Cars, trucks and motorcycles only.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        itemId: string()
          .min(1)
          .describe(
            'The unique RESTful identifier of the item, such as v1|110587051479|0.',
          ),
        compatibilityPayload: looseObject({}).describe(
          'eBay CompatibilityPayload, such as {"compatibilityProperties": [{"name": "Year", "value": "2019"}]}.',
        ),
      }),
    },
    async function checkCompatibility({ itemId, compatibilityPayload }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${BROWSE_API_PATH}/item/${encodeURIComponent(itemId)}/check_compatibility`,
        tokenKind: 'application',
        document: compatibilityPayload,
      });
      return createToolReply(ebayReply);
    },
  );
}
