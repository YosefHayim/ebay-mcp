import type { McpServer } from '@modelcontextprotocol/server';
import {
  boolean,
  enum as choice,
  looseObject,
  number,
  object,
  string,
} from 'zod';

import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';

export function registerTradingAccountTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetAccount.html */
  server.registerTool(
    'ebay_get_account',
    {
      description:
        "Returns the seller's eBay invoice: account summary, fees and credits. Prefer ebay_get_transactions for payouts. Uses the Trading call GetAccount.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        accountHistorySelection: choice([
          'LastInvoice',
          'BetweenSpecifiedDates',
          'OrderId',
        ])
          .optional()
          .describe(
            'Which entries to return. BetweenSpecifiedDates needs beginDate and endDate; OrderId needs orderId.',
          ),
        beginDate: string()
          .optional()
          .describe(
            'First day, as YYYY-MM-DD, at most four months back. Only with BetweenSpecifiedDates.',
          ),
        endDate: string().optional().describe('Last day, as YYYY-MM-DD.'),
        orderId: string().optional().describe('Only entries of this order.'),
        itemId: string()
          .optional()
          .describe(
            'Only entries of this item; all other filters are then ignored.',
          ),
        pageNumber: number()
          .int()
          .min(1)
          .default(1)
          .describe('Page to return, starting at 1.'),
        entriesPerPage: number()
          .int()
          .min(1)
          .max(2000)
          .default(500)
          .describe('How many account entries one page holds, up to 2000.'),
        moreFields: looseObject({})
          .optional()
          .describe(
            'More GetAccount fields with their eBay XML names, such as ExcludeBalance, ExcludeSummary, IncludeConversionRate, IncludeNettedEntries, Currency or AccountEntrySortType.',
          ),
      }),
    },
    async function getAccount({
      accountHistorySelection,
      beginDate,
      endDate,
      orderId,
      itemId,
      pageNumber,
      entriesPerPage,
      moreFields,
    }) {
      const tradingReply = await client.sendTradingCall('GetAccount', {
        ...moreFields,
        AccountHistorySelection: accountHistorySelection,
        BeginDate: beginDate,
        EndDate: endDate,
        OrderID: orderId,
        ItemID: itemId,
        Pagination: { EntriesPerPage: entriesPerPage, PageNumber: pageNumber },
      });
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetUser.html */
  server.registerTool(
    'ebay_trading_get_user',
    {
      description:
        "Returns an eBay user's profile data, the signed-in user's when userId is left out. For your own account prefer ebay_get_user. Uses the Trading call GetUser.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        userId: string().optional().describe('The user to look up.'),
        itemId: string()
          .optional()
          .describe(
            'A finished listing you and that user share; eBay needs it for some details.',
          ),
        includeFeatureEligibility: boolean()
          .optional()
          .describe('True to also return whether the user may sell.'),
      }),
    },
    async function getTradingUser({
      userId,
      itemId,
      includeFeatureEligibility,
    }) {
      const tradingReply = await client.sendTradingCall('GetUser', {
        UserID: userId,
        ItemID: itemId,
        IncludeFeatureEligibility: includeFeatureEligibility,
      });
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetUserContactDetails.html */
  server.registerTool(
    'ebay_get_user_contact_details',
    {
      description:
        'Returns contact details of a user you share a bid or order with on one listing. Uses the Trading call GetUserContactDetails.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        itemId: string().describe('The listing you both took part in.'),
        contactId: string().describe('The user ID whose details you want.'),
        requesterId: string().describe('Your own user ID.'),
      }),
    },
    async function getUserContactDetails({ itemId, contactId, requesterId }) {
      const tradingReply = await client.sendTradingCall(
        'GetUserContactDetails',
        { ItemID: itemId, ContactID: contactId, RequesterID: requesterId },
      );
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetUserPreferences.html */
  server.registerTool(
    'ebay_trading_get_user_preferences',
    {
      description:
        "Returns the seller's account preferences for the groups you switch on. Uses the Trading call GetUserPreferences.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        showPreferences: looseObject({}).describe(
          'The preference groups to return, each set to true: ShowBidderNoticePreferences, ShowCombinedPaymentPreferences, ShowSellerPaymentPreferences, ShowSellerReturnPreferences, ShowSellerProfilePreferences, ShowUnpaidItemAssistancePreference, ShowOutOfStockControlPreference, ShowDispatchCutoffTimePreferences, ShowEndOfAuctionEmailPreferences, ShowSellerFavoriteItemPreferences, ShowEmailShipmentTrackingNumberPreference, ShowRequiredShipPhoneNumberPreference, ShowSellerExcludeShipToLocationPreference, ShowPurchaseReminderEmailPreferences, ShowUnpaidItemAssistanceExclusionList, ShowGlobalShippingProgramPreference, ShowGlobalShippingProgramListingPreference, ShowOverrideGSPServiceWithIntlServicePreference, ShowPickupDropoffPreferences. Example: {"ShowSellerPaymentPreferences": true}.',
        ),
      }),
    },
    async function getTradingUserPreferences({ showPreferences }) {
      const tradingReply = await client.sendTradingCall(
        'GetUserPreferences',
        showPreferences,
      );
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/SetUserPreferences.html */
  server.registerTool(
    'ebay_trading_set_user_preferences',
    {
      description:
        "Changes the seller's account preferences, which affects how listings and orders behave; ask the seller first. Uses the Trading call SetUserPreferences.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        preferences: looseObject({}).describe(
          'Only the preference groups to change, with their eBay XML names, such as SellerPaymentPreferences, CombinedPaymentPreferences, UnpaidItemAssistancePreferences, DispatchCutoffTimePreference, OutOfStockControlPreference, BidderNoticePreferences, SellerFavoriteItemPreferences, EndOfAuctionEmailPreferences, EmailShipmentTrackingNumberPreference, RequiredShipPhoneNumberPreference, PurchaseReminderEmailPreferences, GlobalShippingProgramListingPreference or OverrideGSPserviceWithIntlService. Example: {"OutOfStockControlPreference": true}.',
        ),
      }),
    },
    async function setTradingUserPreferences({ preferences }) {
      const tradingReply = await client.sendTradingCall(
        'SetUserPreferences',
        preferences,
      );
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetTaxTable.html */
  server.registerTool(
    'ebay_get_tax_table',
    {
      description:
        "Returns the seller's sales tax table with every tax jurisdiction of the site. Prefer ebay_get_sales_taxes. Uses the Trading call GetTaxTable.",
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function getTaxTable() {
      const tradingReply = await client.sendTradingCall('GetTaxTable', {
        DetailLevel: 'ReturnAll',
      });
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/SetTaxTable.html */
  server.registerTool(
    'ebay_set_tax_table',
    {
      description:
        'Adds or changes sales tax rates buyers are charged; ask the seller first. Prefer ebay_create_or_replace_sales_tax. Uses the Trading call SetTaxTable.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        taxTable: looseObject({}).describe(
          'The TaxTable: one TaxJurisdiction per state or province, each with JurisdictionID, SalesTaxPercent and ShippingIncludedInTax. Example: {"TaxJurisdiction": [{"JurisdictionID": "CA", "SalesTaxPercent": 7.25, "ShippingIncludedInTax": false}]}.',
        ),
      }),
    },
    async function setTaxTable({ taxTable }) {
      const tradingReply = await client.sendTradingCall('SetTaxTable', {
        TaxTable: taxTable,
      });
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetShippingDiscountProfiles.html */
  server.registerTool(
    'ebay_get_shipping_discount_profiles',
    {
      description:
        "Returns the seller's shipping discount rules and packaging and handling costs. Uses the Trading call GetShippingDiscountProfiles.",
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function getShippingDiscountProfiles() {
      const tradingReply = await client.sendTradingCall(
        'GetShippingDiscountProfiles',
        {},
      );
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/SetShippingDiscountProfiles.html */
  server.registerTool(
    'ebay_set_shipping_discount_profiles',
    {
      description:
        'Adds, updates or deletes shipping discount rules, which changes what buyers pay; ask the seller first. Uses the Trading call SetShippingDiscountProfiles.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        modifyActionCode: choice(['Add', 'Update', 'Delete']).describe(
          'What to do with the rule.',
        ),
        combinedDuration: choice([
          'Days_3',
          'Days_5',
          'Days_7',
          'Days_14',
          'Days_30',
          'Ineligible',
        ]).describe(
          'How many days after a purchase orders can still be combined.',
        ),
        currencyId: string()
          .optional()
          .describe('The currency of the discounts, such as USD.'),
        discounts: looseObject({})
          .optional()
          .describe(
            'The rule containers with their eBay XML names: FlatShippingDiscount, CalculatedShippingDiscount, CalculatedHandlingDiscount or PromotionalShippingDiscountDetails. Example: {"FlatShippingDiscount": {"DiscountName": "EachAdditionalAmount", "DiscountProfile": {"DiscountProfileName": "Extra item", "EachAdditionalAmount": {"#text": "1.00", "@_currencyID": "USD"}}}}.',
          ),
      }),
    },
    async function setShippingDiscountProfiles({
      modifyActionCode,
      combinedDuration,
      currencyId,
      discounts,
    }) {
      const tradingReply = await client.sendTradingCall(
        'SetShippingDiscountProfiles',
        {
          ...discounts,
          ModifyActionCode: modifyActionCode,
          CombinedDuration: combinedDuration,
          CurrencyID: currencyId,
        },
      );
      return createToolReply(tradingReply);
    },
  );
}
