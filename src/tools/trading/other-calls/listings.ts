import type { McpServer } from '@modelcontextprotocol/server';
import {
  array,
  boolean,
  enum as choice,
  int,
  looseObject,
  object,
  string,
} from 'zod';

import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';

const ITEM_RULES =
  'Trading API Item fields with their eBay XML names, such as Title, Description, PrimaryCategory, StartPrice, Quantity, ConditionID, Country, Currency, ListingDuration, and SellerProfiles. Write an attribute with "@_", as in StartPrice: {"#text": "9.99", "@_currencyID": "USD"}.';

const BULK_RESULT_RULE =
  'Some can fail while others succeed: check the errors of each one, and send again only the failed ones.';

const itemIdDescription = 'The eBay item ID.';

const amountSchema = object({
  amount: string().describe('The price, such as 19.99.'),
  currency: string().describe('The currency code, such as USD.'),
});

const secondChanceFields = {
  itemId: string().describe('The item ID of the ended auction.'),
  recipientBidderUserId: string().describe(
    'The eBay user ID of the one bidder who did not win and gets the offer.',
  ),
  duration: choice(['Days_1', 'Days_3', 'Days_5', 'Days_7']).describe(
    'How long the bidder has to buy.',
  ),
  buyItNowPrice: amountSchema
    .optional()
    .describe(
      'Only for eBay Motors and some high-price categories when the reserve price was not met.',
    ),
  sellerMessage: string()
    .max(1000)
    .optional()
    .describe('A message to the bidder, without HTML, asterisks, or quotes.'),
};

export function registerTradingListingTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/AddItems.html */
  server.registerTool(
    'ebay_add_items',
    {
      description: `Lists up to 5 new items at once, without variations, and charges any listing fees; ask the seller first. ${BULK_RESULT_RULE} Uses the Trading call AddItems.`,
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        items: array(looseObject({}))
          .min(1)
          .max(5)
          .describe(
            `One Item per new listing. ${ITEM_RULES} The reply's CorrelationID is the position of the item, starting at 1.`,
          ),
      }),
    },
    async function addItems({ items }) {
      const itemContainers = items.map(
        function toItemContainer(listingFields, position) {
          return { MessageID: String(position + 1), Item: listingFields };
        },
      );

      const tradingReply = await client.sendTradingCall('AddItems', {
        AddItemRequestContainer: itemContainers,
      });
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/AddSecondChanceItem.html */
  server.registerTool(
    'ebay_add_second_chance_item',
    {
      description:
        'Sends a Second Chance Offer to a bidder who did not win an ended auction; ask the seller first. Prefer ebay_create_second_chance_listing. Uses the Trading call AddSecondChanceItem.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object(secondChanceFields),
    },
    async function addSecondChanceItem({
      itemId,
      recipientBidderUserId,
      duration,
      buyItNowPrice,
      sellerMessage,
    }) {
      let buyItNowElement: Record<string, string> | undefined;

      if (buyItNowPrice != null) {
        buyItNowElement = {
          '#text': buyItNowPrice.amount,
          '@_currencyID': buyItNowPrice.currency,
        };
      }

      const tradingReply = await client.sendTradingCall('AddSecondChanceItem', {
        ItemID: itemId,
        RecipientBidderUserID: recipientBidderUserId,
        Duration: duration,
        BuyItNowPrice: buyItNowElement,
        SellerMessage: sellerMessage,
      });
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/VerifyAddSecondChanceItem.html */
  server.registerTool(
    'ebay_verify_add_second_chance_item',
    {
      description:
        'Checks a Second Chance Offer and returns its fees without sending it. Uses the Trading call VerifyAddSecondChanceItem.',
      annotations: { readOnlyHint: true },
      inputSchema: object(secondChanceFields),
    },
    async function verifyAddSecondChanceItem({
      itemId,
      recipientBidderUserId,
      duration,
      buyItNowPrice,
      sellerMessage,
    }) {
      let buyItNowElement: Record<string, string> | undefined;

      if (buyItNowPrice != null) {
        buyItNowElement = {
          '#text': buyItNowPrice.amount,
          '@_currencyID': buyItNowPrice.currency,
        };
      }

      const tradingReply = await client.sendTradingCall(
        'VerifyAddSecondChanceItem',
        {
          ItemID: itemId,
          RecipientBidderUserID: recipientBidderUserId,
          Duration: duration,
          BuyItNowPrice: buyItNowElement,
          SellerMessage: sellerMessage,
        },
      );
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/VerifyRelistItem.html */
  server.registerTool(
    'ebay_verify_relist_item',
    {
      description:
        'Checks a relist of an ended item and returns its fees without listing it. Run it before ebay_relist_item. Uses the Trading call VerifyRelistItem.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        itemId: string().describe('The eBay item ID of the ended listing.'),
        listing: looseObject({})
          .optional()
          .describe(`Fields to change while relisting. ${ITEM_RULES}`),
        deletedFields: array(string())
          .optional()
          .describe(
            'Fields to remove from the listing, such as Item.SubTitle. Case matters.',
          ),
      }),
    },
    async function verifyRelistItem({ itemId, listing, deletedFields }) {
      const tradingReply = await client.sendTradingCall('VerifyRelistItem', {
        Item: { ...listing, ItemID: itemId },
        DeletedField: deletedFields,
      });
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/AddToItemDescription.html */
  server.registerTool(
    'ebay_add_to_item_description',
    {
      description:
        "Appends text to the end of a live listing's description, which buyers see; ask the seller first. Uses the Trading call AddToItemDescription.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        itemId: string().describe(itemIdDescription),
        description: string().describe('The text to add.'),
      }),
    },
    async function addToItemDescription({ itemId, description }) {
      const tradingReply = await client.sendTradingCall(
        'AddToItemDescription',
        { ItemID: itemId, Description: description },
      );
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/EndItems.html */
  server.registerTool(
    'ebay_end_items',
    {
      description: `Ends up to 10 live listings early, which can't be undone; ask the seller first. ${BULK_RESULT_RULE} Uses the Trading call EndItems.`,
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        listings: array(
          object({
            itemId: string().describe(itemIdDescription),
            endingReason: choice([
              'NotAvailable',
              'Incorrect',
              'LostOrBroken',
              'OtherListingError',
              'SellToHighBidder',
              'Sold',
            ]).describe(
              'Why the listing ends. SellToHighBidder is only for an auction with bids.',
            ),
          }),
        )
          .min(1)
          .max(10)
          .describe(
            "The listings to end. The reply's CorrelationID is the item ID.",
          ),
      }),
    },
    async function endItems({ listings }) {
      const endingContainers = listings.map(
        function toEndingContainer(listing) {
          return {
            MessageID: listing.itemId,
            ItemID: listing.itemId,
            EndingReason: listing.endingReason,
          };
        },
      );

      const tradingReply = await client.sendTradingCall('EndItems', {
        EndItemRequestContainer: endingContainers,
      });
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/ReviseInventoryStatus.html */
  server.registerTool(
    'ebay_revise_inventory_status',
    {
      description: `Changes the live price or quantity of up to 4 fixed-price listings or variations; ask the seller first. ${BULK_RESULT_RULE} Uses the Trading call ReviseInventoryStatus.`,
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        changes: array(
          object({
            itemId: string().optional().describe(itemIdDescription),
            sku: string()
              .optional()
              .describe(
                "The seller's SKU. A variation needs both itemId and sku.",
              ),
            startPrice: amountSchema.optional().describe('The new price.'),
            quantity: int()
              .min(0)
              .optional()
              .describe('The new available quantity.'),
          }),
        )
          .min(1)
          .max(4)
          .describe(
            'Each change needs itemId or sku, and startPrice or quantity.',
          ),
      }),
    },
    async function reviseInventoryStatus({ changes }) {
      const inventoryStatuses = changes.map(function toInventoryStatus(change) {
        let startPriceElement: Record<string, string> | undefined;

        if (change.startPrice != null) {
          startPriceElement = {
            '#text': change.startPrice.amount,
            '@_currencyID': change.startPrice.currency,
          };
        }

        return {
          ItemID: change.itemId,
          SKU: change.sku,
          StartPrice: startPriceElement,
          Quantity: change.quantity,
        };
      });

      const tradingReply = await client.sendTradingCall(
        'ReviseInventoryStatus',
        { InventoryStatus: inventoryStatuses },
      );
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetSellerEvents.html */
  server.registerTool(
    'ebay_get_seller_events',
    {
      description:
        "Lists the seller's listings that started, ended, or changed in a time range, best under 48 hours. Give startTimeFrom, endTimeFrom, or modTimeFrom. Uses the Trading call GetSellerEvents.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        startTimeFrom: string()
          .optional()
          .describe(
            'Earliest start time, in ISO 8601 such as 2026-01-01T00:00:00.000Z.',
          ),
        startTimeTo: string()
          .optional()
          .describe('Latest start time, in ISO 8601.'),
        endTimeFrom: string()
          .optional()
          .describe('Earliest end time, in ISO 8601.'),
        endTimeTo: string()
          .optional()
          .describe('Latest end time, in ISO 8601.'),
        modTimeFrom: string()
          .optional()
          .describe('Earliest change time, in ISO 8601.'),
        modTimeTo: string()
          .optional()
          .describe('Latest change time, in ISO 8601.'),
        newItemFilter: boolean()
          .optional()
          .describe(
            'True returns only items changed in the change time range.',
          ),
        includeWatchCount: boolean()
          .optional()
          .describe('True adds how many buyers watch each item.'),
        includeVariationSpecifics: boolean()
          .optional()
          .describe('True adds the specifics of each variation.'),
        hideVariations: boolean()
          .optional()
          .describe('True leaves out variation details.'),
      }),
    },
    async function getSellerEvents({
      startTimeFrom,
      startTimeTo,
      endTimeFrom,
      endTimeTo,
      modTimeFrom,
      modTimeTo,
      newItemFilter,
      includeWatchCount,
      includeVariationSpecifics,
      hideVariations,
    }) {
      const tradingReply = await client.sendTradingCall('GetSellerEvents', {
        StartTimeFrom: startTimeFrom,
        StartTimeTo: startTimeTo,
        EndTimeFrom: endTimeFrom,
        EndTimeTo: endTimeTo,
        ModTimeFrom: modTimeFrom,
        ModTimeTo: modTimeTo,
        NewItemFilter: newItemFilter,
        IncludeWatchCount: includeWatchCount,
        IncludeVariationSpecifics: includeVariationSpecifics,
        HideVariations: hideVariations,
      });
      return createToolReply(tradingReply);
    },
  );

  // eBay removed the page of this call but still answers it.
  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/index.html */
  server.registerTool(
    'ebay_upload_site_hosted_pictures',
    {
      description:
        "Copies one picture from a web address into eBay's picture service and returns its eBay address. For a local file use ebay_create_image_from_file. Prefer ebay_create_image_from_url. Uses the Trading call UploadSiteHostedPictures.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        externalPictureUrl: string()
          .startsWith('https://')
          .max(1024)
          .describe('The https address of the picture.'),
        pictureName: string()
          .optional()
          .describe('A name that helps the seller find the picture.'),
        pictureSet: choice(['Standard', 'Supersize', 'Large'])
          .optional()
          .describe('Supersize allows zoom on the listing.'),
        pictureUploadPolicy: choice(['Add', 'ClearAndAdd'])
          .optional()
          .describe(
            "Add keeps the seller's uploaded pictures. ClearAndAdd replaces them all.",
          ),
      }),
    },
    async function uploadSiteHostedPictures({
      externalPictureUrl,
      pictureName,
      pictureSet,
      pictureUploadPolicy,
    }) {
      const tradingReply = await client.sendTradingCall(
        'UploadSiteHostedPictures',
        {
          ExternalPictureURL: externalPictureUrl,
          PictureName: pictureName,
          PictureSet: pictureSet,
          PictureUploadPolicy: pictureUploadPolicy,
        },
      );
      return createToolReply(tradingReply);
    },
  );
}
