import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string, int } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { MARKETING_API_PATH } from './api-path.js';

const limitField = int()
  .min(1)
  .max(200)
  .optional()
  .describe(
    'Specifies the maximum number of discounts returned on a page from the result set.',
  );

const offsetField = int()
  .min(0)
  .optional()
  .describe(
    'Specifies the number of discounts to skip in the result set before returning the first discount in the paginated response.',
  );

const ITEM_PRICE_MARKDOWN_DESCRIPTION =
  'eBay ItemPriceMarkdown. Required: description, promotionImageUrl, promotionStatus (DRAFT or SCHEDULED when new). Also send name, marketplaceId, startDate and endDate. An update replaces the whole discount. The discount itself is written as {"selectedInventoryDiscounts": [{"discountBenefit": {"percentageOffItem": "20"}, "inventoryCriterion": {"inventoryCriterionType": "INVENTORY_BY_VALUE", "listingIds": ["123456789012"]}}]}.';

const ITEM_PROMOTION_DESCRIPTION =
  'eBay ItemPromotion. Required: promotionStatus (DRAFT or SCHEDULED when new); description and promotionImageUrl, except for VOLUME_DISCOUNT; couponConfiguration for CODED_COUPON. Also send name, marketplaceId, startDate, endDate and inventoryCriterion. An update replaces the whole discount. The discount itself is written as {"promotionType": "ORDER_DISCOUNT", "discountRules": [{"discountBenefit": {"percentageOffOrder": "10"}, "discountSpecification": {"minAmount": {"currency": "USD", "value": "50"}}}]}.';

export function registerItemPriceMarkdownTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/item_price_markdown/methods/createItemPriceMarkdownPromotion */
  server.registerTool(
    'ebay_create_item_price_markdown_promotion',
    {
      description:
        'Creates a markdown discount that lowers listing prices directly, with no purchase threshold. It changes what buyers pay.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        itemPriceMarkdown: looseObject({}).describe(
          ITEM_PRICE_MARKDOWN_DESCRIPTION,
        ),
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
      description: 'Returns the full details of one markdown discount.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        promotionId: string()
          .min(1)
          .describe(
            'The markdown discount ID, @ and marketplace ID, such as 1********5@EBAY_US. IDs come from ebay_get_promotions.',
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
        'Replaces a markdown discount, changing live prices. Send every original field; what may change depends on its status.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        promotionId: string()
          .min(1)
          .describe(
            'The markdown discount to replace, written ID@marketplace, such as 1********5@EBAY_US. From ebay_get_promotions.',
          ),
        itemPriceMarkdown: looseObject({}).describe(
          ITEM_PRICE_MARKDOWN_DESCRIPTION,
        ),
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
        'Deletes a markdown discount. A RUNNING one cannot be deleted: change its endDate with ebay_update_item_price_markdown_promotion.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        promotionId: string()
          .min(1)
          .describe(
            'The markdown discount to delete, written ID@marketplace, such as 1********5@EBAY_US. From ebay_get_promotions.',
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
        'Creates a discount buyers get after meeting a condition: order discount, volume pricing or coupon code.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        itemPromotion: looseObject({}).describe(ITEM_PROMOTION_DESCRIPTION),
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
        'Returns the full details of one threshold discount, such as an order discount, volume pricing or coupon.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        promotionId: string()
          .min(1)
          .describe(
            'The threshold discount ID, @ and marketplace ID, such as 1********5@EBAY_US. IDs come from ebay_get_promotions.',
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
        'Replaces a threshold discount on a live account. Send every original field; what may change depends on its status.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        promotionId: string()
          .min(1)
          .describe(
            'The threshold discount to replace, written ID@marketplace, such as 1********5@EBAY_US. From ebay_get_promotions.',
          ),
        itemPromotion: looseObject({}).describe(ITEM_PROMOTION_DESCRIPTION),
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
        'Deletes a threshold discount. A RUNNING one cannot be deleted: change its endDate with ebay_update_item_promotion.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        promotionId: string()
          .min(1)
          .describe(
            'The threshold discount to delete, written ID@marketplace, such as 1********5@EBAY_US. From ebay_get_promotions.',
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
      description: 'Lists the listings covered by one discount.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        limit: limitField,
        offset: offsetField,
        promotionId: string()
          .min(1)
          .describe(
            'The discount ID, @ and marketplace ID, such as 1********5@EBAY_US. IDs come from ebay_get_promotions.',
          ),
        sort: string()
          .optional()
          .describe(
            'AVAILABLE, PRICE or TITLE. Put - in front to reverse, such as -TITLE.',
          ),
        status: string()
          .optional()
          .describe(
            'Only for markdown discounts. The one supported value is MARKED_DOWN, meaning active markdowns.',
          ),
      }),
    },
    async function getListingSet({ limit, offset, promotionId, sort, status }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/promotion/${encodeURIComponent(promotionId)}/get_listing_set`,
        tokenKind: 'user',
        query: { limit, offset, sort, status },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/promotion/methods/getPromotions */
  server.registerTool(
    'ebay_get_promotions',
    {
      description:
        "Lists the seller's discounts on one marketplace that are not deleted, with their IDs.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        limit: limitField,
        marketplaceId: string()
          .min(1)
          .describe(
            'The marketplace where the discounts are, such as EBAY_US.',
          ),
        offset: offsetField,
        promotionStatus: string()
          .optional()
          .describe(
            'Only one state, such as DRAFT, SCHEDULED, RUNNING, PAUSED or ENDED.',
          ),
        promotionType: string()
          .optional()
          .describe(
            'CODED_COUPON, MARKDOWN_SALE, ORDER_DISCOUNT or VOLUME_DISCOUNT.',
          ),
        q: string()
          .optional()
          .describe(
            'eBay filters the response by returning only the discounts that contain the supplied keywords in the title.',
          ),
        sort: string()
          .optional()
          .describe(
            'START_DATE, END_DATE or PROMOTION_NAME. Put - in front to reverse, such as -PROMOTION_NAME.',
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
        'Pauses a RUNNING threshold discount so buyers no longer get it. Markdown discounts cannot be paused.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        promotionId: string()
          .min(1)
          .describe(
            'The running discount to pause, written ID@marketplace, such as 1********5@EBAY_US. From ebay_get_promotions.',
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
        'Restarts a PAUSED threshold discount, so buyers get it again on the live account.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        promotionId: string()
          .min(1)
          .describe(
            'The paused discount and its marketplace, joined with @, such as <promotion ID>@EBAY_US. Find the ID with ebay_get_promotions.',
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
        "Returns a report of the seller's running, paused and ended discounts on one marketplace.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        limit: limitField,
        marketplaceId: string()
          .min(1)
          .describe('The marketplace to report on, such as EBAY_US.'),
        offset: offsetField,
        promotionStatus: string()
          .optional()
          .describe('Report only one state, such as RUNNING, PAUSED or ENDED.'),
        promotionType: string()
          .optional()
          .describe(
            'Report only one type: CODED_COUPON, MARKDOWN_SALE, ORDER_DISCOUNT or VOLUME_DISCOUNT.',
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
        "Returns summary results for all the seller's discounts on one marketplace.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string()
          .min(1)
          .describe('The marketplace to summarize, such as EBAY_US.'),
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
