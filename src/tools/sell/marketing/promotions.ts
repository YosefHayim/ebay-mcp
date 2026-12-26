import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { MARKETING_API_PATH } from './request-parts.js';

const limitField = string()
  .optional()
  .describe(
    'Specifies the maximum number of discounts returned on a page from the result set.',
  );

const offsetField = string()
  .optional()
  .describe(
    'Specifies the number of discounts to skip in the result set before returning the first discount in the paginated response.',
  );

const ITEM_PRICE_MARKDOWN_DESCRIPTION =
  'eBay ItemPriceMarkdown. Required: description, promotionImageUrl, promotionStatus (DRAFT or SCHEDULED when new). Also send name, marketplaceId, startDate and endDate. An update replaces the whole discount. Such as {"promotionStatus": "SCHEDULED", "selectedInventoryDiscounts": [{"discountBenefit": {"percentageOffItem": "20"}, "inventoryCriterion": {"inventoryCriterionType": "INVENTORY_BY_VALUE", "listingIds": ["123456789012"]}}]}.';

const ITEM_PROMOTION_DESCRIPTION =
  'eBay ItemPromotion. Required: promotionStatus (DRAFT or SCHEDULED when new); description and promotionImageUrl, except for VOLUME_DISCOUNT; couponConfiguration for CODED_COUPON. Also send name, marketplaceId, startDate, endDate and inventoryCriterion. An update replaces the whole discount. Such as {"promotionType": "ORDER_DISCOUNT", "promotionStatus": "SCHEDULED", "discountRules": [{"discountBenefit": {"percentageOffOrder": "10"}, "discountSpecification": {"minAmount": {"currency": "USD", "value": "50"}}}]}.';

export function registerItemPriceMarkdownTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/item_price_markdown/methods/createItemPriceMarkdownPromotion */
  server.registerTool(
    'ebay_create_item_price_markdown_promotion',
    {
      description:
        'This method creates an item price markdown discount (know simply as a "markdown discount") where a discount amount is applied directly to the items included in the discount.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        itemPriceMarkdown: looseObject({})
          .optional()
          .describe(ITEM_PRICE_MARKDOWN_DESCRIPTION),
      }),
    },
    async function createItemPriceMarkdownPromotion({ itemPriceMarkdown }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/item_price_markdown`,
        tokenKind: 'user',
        document: itemPriceMarkdown,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/item_price_markdown/methods/getItemPriceMarkdownPromotion */
  server.registerTool(
    'ebay_get_item_price_markdown_promotion',
    {
      description:
        "This method returns the complete details of the item price markdown discount that's indicated by the promotion_id path parameter.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        promotionId: string()
          .min(1)
          .describe(
            'This path parameter takes a concatenation of the ID of the discount you want to retrieve plus the marketplace ID on which the discount is hosted.',
          ),
      }),
    },
    async function getItemPriceMarkdownPromotion({ promotionId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/item_price_markdown/${encodeURIComponent(promotionId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/item_price_markdown/methods/updateItemPriceMarkdownPromotion */
  server.registerTool(
    'ebay_update_item_price_markdown_promotion',
    {
      description:
        'This method updates the specified item price markdown discount with the new configuration that you supply in the payload of the request.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        promotionId: string()
          .min(1)
          .describe(
            'This path parameter takes a concatenation of the ID of the discount you want to update plus the marketplace ID on which the discount is hosted.',
          ),
        itemPriceMarkdown: looseObject({})
          .optional()
          .describe(ITEM_PRICE_MARKDOWN_DESCRIPTION),
      }),
    },
    async function updateItemPriceMarkdownPromotion({
      promotionId,
      itemPriceMarkdown,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'PUT',
        path: `${MARKETING_API_PATH}/item_price_markdown/${encodeURIComponent(promotionId)}`,
        tokenKind: 'user',
        document: itemPriceMarkdown,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/item_price_markdown/methods/deleteItemPriceMarkdownPromotion */
  server.registerTool(
    'ebay_delete_item_price_markdown_promotion',
    {
      description:
        'This method deletes the item price markdown discount specified by the promotion_id path parameter.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        promotionId: string()
          .min(1)
          .describe(
            'This path parameter takes a concatenation of the ID of the discount you want to delete plus the marketplace ID on which the discount is hosted.',
          ),
      }),
    },
    async function deleteItemPriceMarkdownPromotion({ promotionId }) {
      const ebayReply = await client.sendRequest({
        method: 'DELETE',
        path: `${MARKETING_API_PATH}/item_price_markdown/${encodeURIComponent(promotionId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );
}

export function registerItemPromotionTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/item_promotion/methods/createItemPromotion */
  server.registerTool(
    'ebay_create_item_promotion',
    {
      description:
        'This method creates an item discount, where the buyer receives a discount when they meet the specific buying criteria.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        itemPromotion: looseObject({})
          .optional()
          .describe(ITEM_PROMOTION_DESCRIPTION),
      }),
    },
    async function createItemPromotion({ itemPromotion }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/item_promotion`,
        tokenKind: 'user',
        document: itemPromotion,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/item_promotion/methods/getItemPromotion */
  server.registerTool(
    'ebay_get_item_promotion',
    {
      description:
        'This method returns the complete details of the threshold discount specified by the promotion_id path parameter.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        promotionId: string()
          .min(1)
          .describe(
            'This path parameter takes a concatenation of the ID of the discount you want to retrieve plus the marketplace ID on which the discount is hosted.',
          ),
      }),
    },
    async function getItemPromotion({ promotionId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/item_promotion/${encodeURIComponent(promotionId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/item_promotion/methods/updateItemPromotion */
  server.registerTool(
    'ebay_update_item_promotion',
    {
      description:
        'This method updates the specified threshold discount with the new configuration that you supply in the request.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        promotionId: string()
          .min(1)
          .describe(
            'This path parameter takes a concatenation of the ID of the discount you want to update plus the marketplace ID on which the discount is hosted.',
          ),
        itemPromotion: looseObject({})
          .optional()
          .describe(ITEM_PROMOTION_DESCRIPTION),
      }),
    },
    async function updateItemPromotion({ promotionId, itemPromotion }) {
      const ebayReply = await client.sendRequest({
        method: 'PUT',
        path: `${MARKETING_API_PATH}/item_promotion/${encodeURIComponent(promotionId)}`,
        tokenKind: 'user',
        document: itemPromotion,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/item_promotion/methods/deleteItemPromotion */
  server.registerTool(
    'ebay_delete_item_promotion',
    {
      description:
        'This method deletes the threshold discount specified by the promotion_id path parameter.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        promotionId: string()
          .min(1)
          .describe(
            'This path parameter takes a concatenation of the ID of the discount you want to delete plus the marketplace ID on which the discount is hosted.',
          ),
      }),
    },
    async function deleteItemPromotion({ promotionId }) {
      const ebayReply = await client.sendRequest({
        method: 'DELETE',
        path: `${MARKETING_API_PATH}/item_promotion/${encodeURIComponent(promotionId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );
}

export function registerPromotionTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/promotion/methods/getListingSet */
  server.registerTool(
    'ebay_get_listing_set',
    {
      description:
        'This method returns the set of listings associated with the promotion_id specified in the path parameter.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        limit: limitField,
        offset: offsetField,
        promotionId: string()
          .min(1)
          .describe(
            'This path parameter takes a concatenation of the ID of the discount associated with the listing set plus the marketplace ID on which the discount is hosted.',
          ),
        q: string().optional().describe('Reserved for future use.'),
        sort: string()
          .optional()
          .describe(
            'Specifies the order in which to sort the associated listings in the response.',
          ),
        status: string()
          .optional()
          .describe(
            'This query parameter applies only to markdown discounts. It filters the response based on the indicated status of the discount.',
          ),
      }),
    },
    async function getListingSet({
      limit,
      offset,
      promotionId,
      q,
      sort,
      status,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/promotion/${encodeURIComponent(promotionId)}/get_listing_set`,
        tokenKind: 'user',
        query: { limit, offset, q, sort, status },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/promotion/methods/getPromotions */
  server.registerTool(
    'ebay_get_promotions',
    {
      description:
        "This method returns a list of a seller's undeleted discounts.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        limit: limitField,
        marketplaceId: string().describe(
          'This parameter specifies eBay marketplace ID of the site where the discount is hosted.',
        ),
        offset: offsetField,
        promotionStatus: string()
          .optional()
          .describe(
            'This parameter specifies the discount state by which you want to filter the results.',
          ),
        promotionType: string()
          .optional()
          .describe(
            'This parameter specifies the campaign discounts type by which you want to filter the results.',
          ),
        q: string()
          .optional()
          .describe(
            'eBay filters the response by returning only the discounts that contain the supplied keywords in the title.',
          ),
        sort: string()
          .optional()
          .describe(
            'Specifies the order for how to sort the response. If you precede the supplied value with a dash, the response is sorted in reverse order.',
          ),
      }),
    },
    async function getPromotions({
      limit,
      marketplaceId,
      offset,
      promotionStatus,
      promotionType,
      q,
      sort,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/promotion`,
        tokenKind: 'user',
        query: {
          limit,
          marketplace_id: marketplaceId,
          offset,
          promotion_status: promotionStatus,
          promotion_type: promotionType,
          q,
          sort,
        },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/promotion/methods/pausePromotion */
  server.registerTool(
    'ebay_pause_promotion',
    {
      description:
        'This method pauses a currently-active (RUNNING) threshold discount and changes the state of the discount from RUNNING to PAUSED.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        promotionId: string()
          .min(1)
          .describe(
            'This path parameter takes a concatenation of the ID of the active discount being paused plus the marketplace ID on which the discount is hosted.',
          ),
      }),
    },
    async function pausePromotion({ promotionId }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/promotion/${encodeURIComponent(promotionId)}/pause`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/promotion/methods/resumePromotion */
  server.registerTool(
    'ebay_resume_promotion',
    {
      description:
        'This method restarts a threshold discount that was previously paused and changes the state of the discount from PAUSED to RUNNING.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        promotionId: string()
          .min(1)
          .describe(
            'This path parameter takes a concatenation of the ID of the paused discount being resumed with the listing set plus the marketplace ID on which the discount is…',
          ),
      }),
    },
    async function resumePromotion({ promotionId }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/promotion/${encodeURIComponent(promotionId)}/resume`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );
}

export function registerPromotionReportTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/promotion_report/methods/getPromotionReports */
  server.registerTool(
    'ebay_get_promotion_reports',
    {
      description:
        "This method generates a report that lists the seller's running, paused, and ended discounts for the specified eBay marketplace.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        limit: limitField,
        marketplaceId: string().describe(
          'This parameter specifies the eBay marketplace ID of the site for which you want the discounts report.',
        ),
        offset: offsetField,
        promotionStatus: string()
          .optional()
          .describe(
            'This parameter specifies the discount state by which you want to filter the results.',
          ),
        promotionType: string()
          .optional()
          .describe(
            'This parameter specifies the campaign discount type by which you want to filter the results.',
          ),
        q: string()
          .optional()
          .describe(
            'eBay filters the response by returning only the discounts that contain the supplied keywords in the discount title.',
          ),
      }),
    },
    async function getPromotionReports({
      limit,
      marketplaceId,
      offset,
      promotionStatus,
      promotionType,
      q,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/promotion_report`,
        tokenKind: 'user',
        query: {
          limit,
          marketplace_id: marketplaceId,
          offset,
          promotion_status: promotionStatus,
          promotion_type: promotionType,
          q,
        },
      });
      return createToolReply(ebayReply);
    },
  );
}

export function registerPromotionSummaryReportTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/promotion_summary_report/methods/getPromotionSummaryReport */
  server.registerTool(
    'ebay_get_promotion_summary_report',
    {
      description:
        "This method generates a report that summarizes the seller's discounts for the specified eBay marketplace.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string().describe(
          'This parameter specifies the eBay marketplace ID of the site for which you want a discount summary report.',
        ),
      }),
    },
    async function getPromotionSummaryReport({ marketplaceId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/promotion_summary_report`,
        tokenKind: 'user',
        query: { marketplace_id: marketplaceId },
      });
      return createToolReply(ebayReply);
    },
  );
}
