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

const itemIdDescription = 'The eBay item ID.';

export function registerTradingSiteDetailTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GeteBayDetails.html */
  server.registerTool(
    'ebay_get_ebay_details',
    {
      description:
        "Returns the eBay site's listing values, such as countries, shipping carriers and services, and return policy options. Uses the Trading call GeteBayDetails.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        detailNames: array(
          choice([
            'BuyerRequirementDetails',
            'CountryDetails',
            'CurrencyDetails',
            'DispatchTimeMaxDetails',
            'ExcludeShippingLocationDetails',
            'ItemSpecificDetails',
            'ListingFeatureDetails',
            'ListingStartPriceDetails',
            'PaymentOptionDetails',
            'ProductDetails',
            'RecoupmentPolicyDetails',
            'RegionDetails',
            'RegionOfOriginDetails',
            'ReturnPolicyDetails',
            'ShippingCarrierDetails',
            'ShippingCategoryDetails',
            'ShippingLocationDetails',
            'ShippingPackageDetails',
            'ShippingServiceDetails',
            'SiteDetails',
            'TaxJurisdiction',
            'TimeZoneDetails',
            'UnitOfMeasurementDetails',
            'URLDetails',
            'VariationDetails',
          ]),
        )
          .optional()
          .describe(
            'Which lists to return. Leaving it out returns everything, which is very large.',
          ),
      }),
    },
    async function getEbayDetails({ detailNames }) {
      const tradingReply = await client.sendTradingCall('GeteBayDetails', {
        DetailName: detailNames,
      });
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetDescriptionTemplates.html */
  server.registerTool(
    'ebay_get_description_templates',
    {
      description:
        'Lists the Listing Designer themes and layouts for listing descriptions. Uses the Trading call GetDescriptionTemplates.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        categoryId: string()
          .optional()
          .describe('Only templates for this eBay category.'),
        lastModifiedTime: string()
          .optional()
          .describe('Only templates changed after this time, in ISO 8601.'),
        motorVehicles: boolean()
          .optional()
          .describe(
            'True returns motor vehicle templates and ignores categoryId.',
          ),
      }),
    },
    async function getDescriptionTemplates({
      categoryId,
      lastModifiedTime,
      motorVehicles,
    }) {
      const tradingReply = await client.sendTradingCall(
        'GetDescriptionTemplates',
        {
          CategoryID: categoryId,
          LastModifiedTime: lastModifiedTime,
          MotorVehicles: motorVehicles,
        },
      );
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetItemShipping.html */
  server.registerTool(
    'ebay_get_item_shipping',
    {
      description:
        'Estimates the shipping cost of one unshipped listing to a destination, for each offered service. Give a destination postal code, country code, or both. Uses the Trading call GetItemShipping.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        itemId: string().min(1).describe(itemIdDescription),
        quantitySold: int()
          .min(1)
          .optional()
          .describe('How many units ship, 1 by default.'),
        destinationPostalCode: string()
          .optional()
          .describe('The postal or zip code of the destination.'),
        destinationCountryCode: string()
          .optional()
          .describe('The two-letter country code of the destination.'),
      }),
    },
    async function getItemShipping({
      itemId,
      quantitySold,
      destinationPostalCode,
      destinationCountryCode,
    }) {
      const tradingReply = await client.sendTradingCall('GetItemShipping', {
        ItemID: itemId,
        QuantitySold: quantitySold,
        DestinationPostalCode: destinationPostalCode,
        DestinationCountryCode: destinationCountryCode,
      });
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetStore.html */
  server.registerTool(
    'ebay_trading_get_store',
    {
      description:
        "Returns an eBay Store's settings and custom categories. Prefer ebay_get_store and ebay_get_store_categories for your own store. Uses the Trading call GetStore.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        categoryStructureOnly: boolean()
          .optional()
          .describe('True returns only the store categories.'),
        rootCategoryId: string()
          .optional()
          .describe('Only this store category and the ones under it.'),
        levelLimit: int()
          .min(1)
          .optional()
          .describe('How many category levels to return.'),
        userId: string()
          .optional()
          .describe("Another seller's eBay user ID, to see their store."),
      }),
    },
    async function getTradingStore({
      categoryStructureOnly,
      rootCategoryId,
      levelLimit,
      userId,
    }) {
      const tradingReply = await client.sendTradingCall('GetStore', {
        CategoryStructureOnly: categoryStructureOnly,
        RootCategoryID: rootCategoryId,
        LevelLimit: levelLimit,
        UserID: userId,
      });
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetStoreCategoryUpdateStatus.html */
  server.registerTool(
    'ebay_get_store_category_update_status',
    {
      description:
        'Returns the status of a store category change made with ebay_set_store_categories. Uses the Trading call GetStoreCategoryUpdateStatus.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        taskId: string()
          .min(1)
          .describe('The TaskID that ebay_set_store_categories returned.'),
      }),
    },
    async function getStoreCategoryUpdateStatus({ taskId }) {
      const tradingReply = await client.sendTradingCall(
        'GetStoreCategoryUpdateStatus',
        { TaskID: taskId },
      );
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/SetStoreCategories.html */
  server.registerTool(
    'ebay_set_store_categories',
    {
      description:
        "Adds, renames, moves, or deletes the seller's eBay Store categories, which changes the live store; ask the seller first. Prefer ebay_add_store_category and the other store category tools for one change. Uses the Trading call SetStoreCategories.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        action: choice(['Add', 'Delete', 'Move', 'Rename']).describe(
          'What to do with the categories.',
        ),
        categories: array(looseObject({}))
          .min(1)
          .describe(
            'The store categories, with the eBay fields CategoryID (Rename, Move, Delete), Name (Add, Rename), Order, and ChildCategory, such as {"Name": "Lenses", "Order": 1}.',
          ),
        destinationParentCategoryId: string()
          .optional()
          .describe(
            'For Add or Move: the category to put them under, or -999 for the top level.',
          ),
        itemDestinationCategoryId: string()
          .optional()
          .describe(
            'The category without child categories that gets the listings this change displaces.',
          ),
      }),
    },
    async function setStoreCategories({
      action,
      categories,
      destinationParentCategoryId,
      itemDestinationCategoryId,
    }) {
      const tradingReply = await client.sendTradingCall('SetStoreCategories', {
        Action: action,
        ItemDestinationCategoryID: itemDestinationCategoryId,
        DestinationParentCategoryID: destinationParentCategoryId,
        StoreCategories: { CustomCategory: categories },
      });
      return createToolReply(tradingReply);
    },
  );

  // eBay removed the page of this call but still answers it.
  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/index.html */
  server.registerTool(
    'ebay_get_ad_format_leads',
    {
      description:
        'Lists the buyer leads of classified ad listings. Prefer ebay_get_all_classified_leads or ebay_get_classified_leads_by_item_id. Uses the Trading call GetAdFormatLeads.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        itemId: string()
          .optional()
          .describe('Only leads of this classified ad item ID.'),
        status: choice(['Answered', 'Unanswered'])
          .optional()
          .describe('Only leads with this status.'),
        includeMemberMessages: boolean()
          .optional()
          .describe("True adds each lead's messages."),
        startCreationTime: string()
          .optional()
          .describe(
            'Earliest lead time, in ISO 8601. Use it with endCreationTime.',
          ),
        endCreationTime: string()
          .optional()
          .describe('Latest lead time, in ISO 8601.'),
      }),
    },
    async function getAdFormatLeads({
      itemId,
      status,
      includeMemberMessages,
      startCreationTime,
      endCreationTime,
    }) {
      const tradingReply = await client.sendTradingCall('GetAdFormatLeads', {
        ItemID: itemId,
        Status: status,
        IncludeMemberMessages: includeMemberMessages,
        StartCreationTime: startCreationTime,
        EndCreationTime: endCreationTime,
      });
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetAllBidders.html */
  server.registerTool(
    'ebay_get_all_bidders',
    {
      description:
        'Lists the bidders of an active or recently ended auction. An active auction allows only the ViewAll mode. Uses the Trading call GetAllBidders.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        itemId: string().min(1).describe('The item ID of the auction.'),
        callMode: choice([
          'ViewAll',
          'EndedListing',
          'SecondChanceEligibleEndedListing',
        ])
          .optional()
          .describe(
            'Which bidders to return. SecondChanceEligibleEndedListing lists those who can get a Second Chance Offer.',
          ),
        includeBiddingSummary: boolean()
          .optional()
          .describe("True adds each bidder's bidding history summary."),
      }),
    },
    async function getAllBidders({ itemId, callMode, includeBiddingSummary }) {
      const tradingReply = await client.sendTradingCall('GetAllBidders', {
        ItemID: itemId,
        CallMode: callMode,
        IncludeBiddingSummary: includeBiddingSummary,
      });
      return createToolReply(tradingReply);
    },
  );
}
