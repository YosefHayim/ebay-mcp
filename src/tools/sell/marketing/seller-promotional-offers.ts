import type { McpServer } from '@modelcontextprotocol/server';
import { object, string } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { MARKETING_API_PATH } from './api-path.js';

export function registerSellerPromotionalOfferTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/seller_promotional_offers/methods/getSellerPromotionalOffers */
  server.registerTool(
    'ebay_get_seller_promotional_offers',
    {
      description:
        'Lists the promotions eBay offers this seller, such as lower selling fees, with their terms. Show the terms link to the seller before activating one.',
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function getSellerPromotionalOffers() {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MARKETING_API_PATH}/seller_promotional_offers`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/marketing/resources/seller_promotional_offers/methods/activatePromotion */
  server.registerTool(
    'ebay_activate_promotion',
    {
      description:
        "Signs the seller up for one of eBay's own promotions for sellers, which accepts its terms. It is not a discount for buyers. Show the terms link to the seller and ask first.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        promotionId: string()
          .min(1)
          .describe(
            'The promotion ID, from ebay_get_seller_promotional_offers.',
          ),
        promotionHash: string()
          .min(1)
          .describe(
            'The promotionHash of the same promotion, from ebay_get_seller_promotional_offers.',
          ),
      }),
    },
    async function activatePromotion({ promotionId, promotionHash }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MARKETING_API_PATH}/seller_promotional_offers/activate_promotion`,
        tokenKind: 'user',
        document: { promotionId, promotionHash },
      });
      return createToolReply(ebayReply);
    },
  );
}
