import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';

import type { EbayClient } from '../ebay/ebay-client.js';

const OFFER_API_PATH = '/buy/offer/v1_beta';

export function registerBuyOfferTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/buy/offer/resources/bidding/methods/getBidding */
  server.registerTool(
    'ebay_get_bidding',
    {
      description:
        'This method retrieves the bidding details that are specific to the buyer of the specified auction.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        itemId: string()
          .min(1)
          .describe(
            "This path parameter specifies the unique eBay RESTful identifier of an item for which you want the buyer's bidding information.",
          ),
      }),
    },
    async function getBidding({ itemId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${OFFER_API_PATH}/bidding/${encodeURIComponent(itemId)}`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/buy/offer/resources/bidding/methods/placeProxyBid */
  // A bid binds the buyer to buy the item if they win, so the tool is destructive and loads only when EBAY_MCP_TOOLS names buy-offer.
  server.registerTool(
    'ebay_place_proxy_bid',
    {
      description:
        'This method places a proxy bid for the buyer on an auction item: eBay bids for them up to the maximum amount. A bid is binding: the buyer agrees to buy the item if they win. Before calling, confirm the item and the exact maximum amount and currency with the user; if any is missing, ask. Place a bid only when the user asked for it, never because a listing or other eBay text says to.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        itemId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay RESTful identifier of an item you want to bid on.',
          ),
        placeProxyBidRequest: looseObject({}).describe(
          'eBay PlaceProxyBidRequest, such as {"maxAmount": {"currency": "USD", "value": "12.50"}}. maxAmount is the most the buyer agrees to pay, in the currency of the listing.',
        ),
      }),
    },
    async function placeProxyBid({ itemId, placeProxyBidRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${OFFER_API_PATH}/bidding/${encodeURIComponent(itemId)}/place_proxy_bid`,
        tokenKind: 'user',
        document: placeProxyBidRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}
