import type { McpServer } from '@modelcontextprotocol/server';
import {
  array,
  literal,
  looseObject,
  number,
  object,
  string,
  union,
} from 'zod';

import type { EbayClient } from '../ebay/ebay-client.js';

/** The Trading ListingType for an auction. */
const AUCTION_LISTING_TYPE = 'Chinese';

const listingFormatField = union([literal('FIXED_PRICE'), literal('AUCTION')])
  .optional()
  .describe(
    'FIXED_PRICE (the default) or AUCTION. AUCTION uses the auction calls (AddItem, ReviseItem, EndItem, RelistItem) and sets ListingType Chinese for you.',
  );

const LISTING_RULES =
  'Trading API Item fields with their eBay XML names, such as Title, Description, PrimaryCategory, StartPrice, Quantity, ConditionID, Country, Currency, Location, PostalCode, DispatchTimeMax, ListingDuration, PictureDetails, ItemSpecifics, ShippingDetails, ReturnPolicy, or SellerProfiles. Write an attribute with "@_", as in StartPrice: {"#text": "9.99", "@_currencyID": "USD"}, and repeat an element with an array. FIXED_PRICE: StartPrice is the price and ListingDuration is GTC; ReservePrice and BuyItNowPrice are not allowed. AUCTION: StartPrice is the opening bid, ListingDuration is Days_1, Days_3, Days_5, Days_7, or Days_10 (never GTC), Quantity is 1, ReservePrice is optional, and BuyItNowPrice must be at least 30% above StartPrice.';

const pageNumberField = number()
  .int()
  .min(1)
  .default(1)
  .describe('Page to return, starting at 1.');

const entriesPerPageField = number()
  .int()
  .min(1)
  .max(200)
  .default(50)
  .describe('How many entries one page holds, up to 200.');

export function registerTradingTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetMyeBaySelling.html */
  server.registerTool(
    'ebay_get_active_listings',
    {
      description:
        "Lists the seller's active listings, soonest to end first, with page details. Uses the Trading call GetMyeBaySelling.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        pageNumber: pageNumberField,
        entriesPerPage: entriesPerPageField,
      }),
    },
    async function getActiveListings({ pageNumber, entriesPerPage }) {
      const tradingReply = await client.sendTradingCall('GetMyeBaySelling', {
        ActiveList: {
          Sort: 'TimeLeft',
          Pagination: {
            EntriesPerPage: entriesPerPage,
            PageNumber: pageNumber,
          },
        },
      });
      return {
        content: [
          { type: 'text', text: JSON.stringify(tradingReply, null, 2) },
        ],
      };
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetItem.html */
  server.registerTool(
    'ebay_get_listing',
    {
      description:
        'Returns every detail of one listing by its eBay item ID. Uses the Trading call GetItem.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        itemId: string().describe('The eBay item ID.'),
      }),
    },
    async function getListing({ itemId }) {
      const tradingReply = await client.sendTradingCall('GetItem', {
        ItemID: itemId,
        DetailLevel: 'ReturnAll',
      });
      return {
        content: [
          { type: 'text', text: JSON.stringify(tradingReply, null, 2) },
        ],
      };
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetSellerList.html */
  server.registerTool(
    'ebay_get_seller_list',
    {
      description:
        "Lists the seller's listings that started or end inside a time range of up to 120 days, active or ended. Give the start range or the end range. Uses the Trading call GetSellerList.",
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
        granularityLevel: union([
          literal('Coarse'),
          literal('Medium'),
          literal('Fine'),
        ])
          .optional()
          .describe('How much of each listing to return. Coarse is the least.'),
        pageNumber: pageNumberField,
        entriesPerPage: entriesPerPageField,
      }),
    },
    async function getSellerList({
      startTimeFrom,
      startTimeTo,
      endTimeFrom,
      endTimeTo,
      granularityLevel,
      pageNumber,
      entriesPerPage,
    }) {
      const tradingReply = await client.sendTradingCall('GetSellerList', {
        StartTimeFrom: startTimeFrom,
        StartTimeTo: startTimeTo,
        EndTimeFrom: endTimeFrom,
        EndTimeTo: endTimeTo,
        GranularityLevel: granularityLevel,
        Pagination: { EntriesPerPage: entriesPerPage, PageNumber: pageNumber },
      });
      return {
        content: [
          { type: 'text', text: JSON.stringify(tradingReply, null, 2) },
        ],
      };
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetItemTransactions.html */
  server.registerTool(
    'ebay_get_item_transactions',
    {
      description:
        'Lists the sales of one listing. Without a time range it returns sales changed in the last 30 days. Uses the Trading call GetItemTransactions.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        itemId: string().describe('The eBay item ID.'),
        modTimeFrom: string()
          .optional()
          .describe(
            'Earliest change time, in ISO 8601. Use it with modTimeTo.',
          ),
        modTimeTo: string()
          .optional()
          .describe('Latest change time, in ISO 8601.'),
        numberOfDays: number()
          .int()
          .min(1)
          .max(30)
          .optional()
          .describe(
            'Sales changed in this many past days, used instead of a time range.',
          ),
        pageNumber: pageNumberField,
        entriesPerPage: entriesPerPageField,
      }),
    },
    async function getItemTransactions({
      itemId,
      modTimeFrom,
      modTimeTo,
      numberOfDays,
      pageNumber,
      entriesPerPage,
    }) {
      const tradingReply = await client.sendTradingCall('GetItemTransactions', {
        ItemID: itemId,
        ModTimeFrom: modTimeFrom,
        ModTimeTo: modTimeTo,
        NumberOfDays: numberOfDays,
        Pagination: { EntriesPerPage: entriesPerPage, PageNumber: pageNumber },
      });
      return {
        content: [
          { type: 'text', text: JSON.stringify(tradingReply, null, 2) },
        ],
      };
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetBestOffers.html */
  server.registerTool(
    'ebay_get_best_offers',
    {
      description:
        "Lists Best Offers buyers made on the seller's listings, or on one listing when itemId is given. Uses the Trading call GetBestOffers.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        itemId: string()
          .optional()
          .describe('Only offers on this eBay item ID.'),
        bestOfferId: string().optional().describe('Only this one Best Offer.'),
        bestOfferStatus: union([literal('Active'), literal('All')])
          .optional()
          .describe(
            'Active (the default) or All, which adds offers that ended.',
          ),
        pageNumber: pageNumberField,
        entriesPerPage: entriesPerPageField,
      }),
    },
    async function getBestOffers({
      itemId,
      bestOfferId,
      bestOfferStatus,
      pageNumber,
      entriesPerPage,
    }) {
      const tradingReply = await client.sendTradingCall('GetBestOffers', {
        ItemID: itemId,
        BestOfferID: bestOfferId,
        BestOfferStatus: bestOfferStatus,
        Pagination: { EntriesPerPage: entriesPerPage, PageNumber: pageNumber },
      });
      return {
        content: [
          { type: 'text', text: JSON.stringify(tradingReply, null, 2) },
        ],
      };
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/RespondToBestOffer.html */
  server.registerTool(
    'ebay_respond_to_best_offer',
    {
      description:
        'Accepts, declines, or counters Best Offers on one listing. Accept sells the item at the offer price. Uses the Trading call RespondToBestOffer.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        itemId: string().describe('The eBay item ID the offers are on.'),
        bestOfferIds: array(string())
          .min(1)
          .describe('The Best Offer IDs to answer. Counter takes only one.'),
        decision: union([
          literal('Accept'),
          literal('Decline'),
          literal('Counter'),
        ]).describe('What to do with the offers.'),
        sellerResponse: string()
          .max(250)
          .optional()
          .describe('A short note to the buyer.'),
        counterOfferPrice: object({
          amount: string().describe('The price, such as 19.99.'),
          currency: string().describe('The currency code, such as USD.'),
        })
          .optional()
          .describe('The counter price. Counter needs it.'),
        counterOfferQuantity: number()
          .int()
          .min(1)
          .optional()
          .describe('How many units the counter offer is for.'),
      }),
    },
    async function respondToBestOffer({
      itemId,
      bestOfferIds,
      decision,
      sellerResponse,
      counterOfferPrice,
      counterOfferQuantity,
    }) {
      let counterPriceElement: Record<string, string> | undefined;
      const hasCounterOfferPrice = counterOfferPrice != null;

      if (hasCounterOfferPrice) {
        counterPriceElement = {
          '#text': counterOfferPrice.amount,
          '@_currencyID': counterOfferPrice.currency,
        };
      }

      const tradingReply = await client.sendTradingCall('RespondToBestOffer', {
        ItemID: itemId,
        BestOfferID: bestOfferIds,
        Action: decision,
        SellerResponse: sellerResponse,
        CounterOfferPrice: counterPriceElement,
        CounterOfferQuantity: counterOfferQuantity,
      });
      return {
        content: [
          { type: 'text', text: JSON.stringify(tradingReply, null, 2) },
        ],
      };
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/VerifyAddFixedPriceItem.html */
  server.registerTool(
    'ebay_verify_listing',
    {
      description:
        'Checks a new listing and returns its fees without listing it. Run it before ebay_create_listing. The listing field holds the Item. Uses the Trading call VerifyAddFixedPriceItem, or VerifyAddItem for an AUCTION.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        format: listingFormatField,
        listing: looseObject({}).describe(LISTING_RULES),
      }),
    },
    async function verifyListing({ format, listing }) {
      let callName = 'VerifyAddFixedPriceItem';
      let listingFields: Record<string, unknown> = listing;
      const isAuction = format == 'AUCTION';

      if (isAuction) {
        callName = 'VerifyAddItem';
        listingFields = { ...listing, ListingType: AUCTION_LISTING_TYPE };
      }

      const tradingReply = await client.sendTradingCall(callName, {
        Item: listingFields,
      });
      return {
        content: [
          { type: 'text', text: JSON.stringify(tradingReply, null, 2) },
        ],
      };
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/AddFixedPriceItem.html */
  server.registerTool(
    'ebay_create_listing',
    {
      description:
        'Lists a new item on eBay and returns its item ID and fees. Uses the Trading call AddFixedPriceItem, or AddItem for an AUCTION.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        format: listingFormatField,
        listing: looseObject({}).describe(LISTING_RULES),
      }),
    },
    async function createListing({ format, listing }) {
      let callName = 'AddFixedPriceItem';
      let listingFields: Record<string, unknown> = listing;
      const isAuction = format == 'AUCTION';

      if (isAuction) {
        callName = 'AddItem';
        listingFields = { ...listing, ListingType: AUCTION_LISTING_TYPE };
      }

      const tradingReply = await client.sendTradingCall(callName, {
        Item: listingFields,
      });
      return {
        content: [
          { type: 'text', text: JSON.stringify(tradingReply, null, 2) },
        ],
      };
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/ReviseFixedPriceItem.html */
  server.registerTool(
    'ebay_revise_listing',
    {
      description:
        'Changes fields of a live listing. Send only the fields to change. Uses the Trading call ReviseFixedPriceItem, or ReviseItem for an AUCTION.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        format: listingFormatField,
        itemId: string().describe('The eBay item ID to change.'),
        listing: looseObject({}).describe(
          `The fields to change. ${LISTING_RULES}`,
        ),
      }),
    },
    async function reviseListing({ format, itemId, listing }) {
      let callName = 'ReviseFixedPriceItem';
      const isAuction = format == 'AUCTION';

      if (isAuction) {
        callName = 'ReviseItem';
      }

      const tradingReply = await client.sendTradingCall(callName, {
        Item: { ...listing, ItemID: itemId },
      });
      return {
        content: [
          { type: 'text', text: JSON.stringify(tradingReply, null, 2) },
        ],
      };
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/EndFixedPriceItem.html */
  server.registerTool(
    'ebay_end_listing',
    {
      description:
        'Ends a live listing early. Uses the Trading call EndFixedPriceItem, or EndItem for an AUCTION.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        format: listingFormatField,
        itemId: string().describe('The eBay item ID to end.'),
        endingReason: union([
          literal('NotAvailable'),
          literal('Incorrect'),
          literal('LostOrBroken'),
          literal('OtherListingError'),
          literal('SellToHighBidder'),
        ])
          .default('NotAvailable')
          .describe(
            'Why the listing ends. SellToHighBidder is only for an AUCTION with bids.',
          ),
      }),
    },
    async function endListing({ format, itemId, endingReason }) {
      let callName = 'EndFixedPriceItem';
      const isAuction = format == 'AUCTION';

      if (isAuction) {
        callName = 'EndItem';
      }

      const tradingReply = await client.sendTradingCall(callName, {
        ItemID: itemId,
        EndingReason: endingReason,
      });
      return {
        content: [
          { type: 'text', text: JSON.stringify(tradingReply, null, 2) },
        ],
      };
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/RelistFixedPriceItem.html */
  server.registerTool(
    'ebay_relist_item',
    {
      description:
        'Lists an ended item again as a new listing, with optional changes. Uses the Trading call RelistFixedPriceItem, or RelistItem for an AUCTION.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        format: listingFormatField,
        itemId: string().describe('The eBay item ID of the ended listing.'),
        listing: looseObject({})
          .optional()
          .describe(`Fields to change while relisting. ${LISTING_RULES}`),
      }),
    },
    async function relistItem({ format, itemId, listing }) {
      let callName = 'RelistFixedPriceItem';
      const isAuction = format == 'AUCTION';

      if (isAuction) {
        callName = 'RelistItem';
      }

      const tradingReply = await client.sendTradingCall(callName, {
        Item: { ...listing, ItemID: itemId },
      });
      return {
        content: [
          { type: 'text', text: JSON.stringify(tradingReply, null, 2) },
        ],
      };
    },
  );
}
