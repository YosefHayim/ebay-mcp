import type { McpServer } from '@modelcontextprotocol/server';
import {
  array,
  boolean,
  enum as choice,
  looseObject,
  object,
  string,
} from 'zod';

import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';

const variationKeysField = array(looseObject({}))
  .min(1)
  .optional()
  .describe(
    'Variations of multi-variation listings, each with ItemID and VariationSpecifics, such as {"ItemID": "110", "VariationSpecifics": {"NameValueList": {"Name": "Size", "Value": "M"}}}. Do not give itemIds as well.',
  );

export function registerTradingBuyerTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetMyeBayBuying.html */
  server.registerTool(
    'ebay_get_my_ebay_buying',
    {
      description:
        "Returns the user's buying activity: watched, bid on, won, lost and Best Offer items. Uses the Trading call GetMyeBayBuying.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        lists: looseObject({}).describe(
          'The lists to return: WatchList, BidList, BestOfferList, WonList, LostList, BuyingSummary, FavoriteSearches, FavoriteSellers, SecondChanceOffer, DeletedFromWonList, DeletedFromLostList or UserDefinedLists, each with Include and optionally Sort, DurationInDays or Pagination. HideVariations: true leaves out variation data. Example: {"WatchList": {"Include": true, "Pagination": {"EntriesPerPage": 50, "PageNumber": 1}}}.',
        ),
      }),
    },
    async function getMyEbayBuying({ lists }) {
      const tradingReply = await client.sendTradingCall(
        'GetMyeBayBuying',
        lists,
      );
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetBidderList.html */
  server.registerTool(
    'ebay_get_bidder_list',
    {
      description:
        'Lists items the user is bidding on, has won or has bought, ended at most 30 days ago. Uses the Trading call GetBidderList.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        activeItemsOnly: boolean()
          .optional()
          .describe(
            'True for running listings only; the end times are ignored.',
          ),
        endTimeFrom: string()
          .optional()
          .describe(
            'Earliest end time, in ISO 8601, at most 30 days back. Use it with endTimeTo.',
          ),
        endTimeTo: string()
          .optional()
          .describe('Latest end time, in ISO 8601.'),
        userId: string()
          .optional()
          .describe('Only needed when several user IDs share the sign-in.'),
        granularityLevel: choice(['Medium', 'Fine'])
          .optional()
          .describe('Medium returns less of each item, Fine returns more.'),
      }),
    },
    async function getBidderList({
      activeItemsOnly,
      endTimeFrom,
      endTimeTo,
      userId,
      granularityLevel,
    }) {
      const tradingReply = await client.sendTradingCall('GetBidderList', {
        ActiveItemsOnly: activeItemsOnly,
        EndTimeFrom: endTimeFrom,
        EndTimeTo: endTimeTo,
        UserID: userId,
        GranularityLevel: granularityLevel,
      });
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/AddToWatchList.html */
  server.registerTool(
    'ebay_trading_add_to_watch_list',
    {
      description:
        "Adds running listings to the user's Watch List. Give itemIds or variationKeys, not both. Prefer ebay_add_to_watch_list. Uses the Trading call AddToWatchList.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        itemIds: array(string())
          .min(1)
          .optional()
          .describe('The eBay item IDs to watch.'),
        variationKeys: variationKeysField,
      }),
    },
    async function addToWatchList({ itemIds, variationKeys }) {
      const tradingReply = await client.sendTradingCall('AddToWatchList', {
        ItemID: itemIds,
        VariationKey: variationKeys,
      });
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/RemoveFromWatchList.html */
  server.registerTool(
    'ebay_trading_remove_from_watch_list',
    {
      description:
        "Removes items from the user's Watch List. Give only one of itemIds, variationKeys or removeAllItems. removeAllItems empties the list and cannot be undone; ask the user first. Prefer ebay_remove_from_watch_list. Uses the Trading call RemoveFromWatchList.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        itemIds: array(string())
          .min(1)
          .optional()
          .describe('The eBay item IDs to remove.'),
        variationKeys: variationKeysField,
        removeAllItems: boolean()
          .optional()
          .describe('True removes every watched item.'),
      }),
    },
    async function removeFromWatchList({
      itemIds,
      variationKeys,
      removeAllItems,
    }) {
      const tradingReply = await client.sendTradingCall('RemoveFromWatchList', {
        ItemID: itemIds,
        VariationKey: variationKeys,
        RemoveAllItems: removeAllItems,
      });
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/SetUserNotes.html */
  server.registerTool(
    'ebay_set_user_notes',
    {
      description:
        'Adds, replaces or deletes your private note on an item tracked in My eBay. Name it with itemId, or orderLineItemId. Uses the Trading call SetUserNotes.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        action: choice(['AddOrUpdate', 'Delete']).describe(
          'AddOrUpdate writes the note, replacing the old one. Delete removes it.',
        ),
        noteText: string()
          .optional()
          .describe('The note. AddOrUpdate needs it.'),
        itemId: string().optional().describe('The eBay item ID.'),
        transactionId: string()
          .optional()
          .describe('The sale (transaction) ID, used with itemId.'),
        orderLineItemId: string()
          .optional()
          .describe('One line item, instead of itemId and transactionId.'),
        sku: string().optional().describe('The SKU of one variation.'),
        variationSpecifics: looseObject({})
          .optional()
          .describe(
            'The one variation, such as {"NameValueList": {"Name": "Size", "Value": "M"}}.',
          ),
      }),
    },
    async function setUserNotes({
      action,
      noteText,
      itemId,
      transactionId,
      orderLineItemId,
      sku,
      variationSpecifics,
    }) {
      const tradingReply = await client.sendTradingCall('SetUserNotes', {
        Action: action,
        NoteText: noteText,
        ItemID: itemId,
        TransactionID: transactionId,
        OrderLineItemID: orderLineItemId,
        SKU: sku,
        VariationSpecifics: variationSpecifics,
      });
      return createToolReply(tradingReply);
    },
  );
}
