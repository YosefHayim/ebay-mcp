import type { McpServer } from '@modelcontextprotocol/server';
import { array, enum as choice, int, looseObject, object, string } from 'zod';

import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import {
  FEES_AND_WARNINGS,
  VIOLATIONS_AND_WARNINGS,
  WARNINGS,
} from './answer-fields.js';
import { createIdempotencyKey } from './idempotency-key.js';

/** @see https://developer.ebay.com/develop/api/sell/listing#sell-listing-mutation-bulkupdateinventory */
const MAX_ITEMS_PER_INVENTORY_UPDATE = 4;

const LISTING_IDS = 'listing { listingId sku marketplace }';

const UPDATE_LISTING_MUTATION = `
mutation UpdateListing($input: UpdateListingInput!) {
  updateListing(input: $input) {
    __typename
    ... on UpdateListingSuccess { ${LISTING_IDS} ${FEES_AND_WARNINGS} }
    ... on UpdateListingValidationSuccess { ${LISTING_IDS} ${FEES_AND_WARNINGS} }
    ... on UpdateListingValidationError { ${VIOLATIONS_AND_WARNINGS} }
  }
}`;

const RELIST_LISTING_MUTATION = `
mutation RelistListing($input: RelistListingInput!) {
  relistListing(input: $input) {
    __typename
    ... on RelistListingSuccess { ${LISTING_IDS} ${FEES_AND_WARNINGS} }
    ... on RelistListingValidationSuccess { ${LISTING_IDS} ${FEES_AND_WARNINGS} }
    ... on RelistListingValidationError { ${VIOLATIONS_AND_WARNINGS} }
  }
}`;

const END_LISTING_MUTATION = `
mutation EndListing($input: EndListingInput!) {
  endListing(input: $input) {
    __typename
    ... on EndListingSuccess { ${LISTING_IDS} ${WARNINGS} }
    ... on EndListingValidationError { ${VIOLATIONS_AND_WARNINGS} }
  }
}`;

const UPDATED_ITEMS = `successes { listingItemIdentifier { listingId sku } ${WARNINGS} }`;

const REFUSED_ITEMS = `
      errorCode
      errorMessage
      failures {
        listingItemIdentifier { listingId sku }
        violations { violationCode violationDescription inputPath additionalInformation { name value } }
        ${WARNINGS}
      }`;

const BULK_UPDATE_INVENTORY_MUTATION = `
mutation BulkUpdateInventory($input: BulkUpdateInventoryInput!) {
  bulkUpdateInventory(input: $input) {
    __typename
    ... on BulkUpdateInventorySuccess { ${UPDATED_ITEMS} }
    ... on BulkUpdateInventoryPartialFailure { ${UPDATED_ITEMS} ${REFUSED_ITEMS} }
    ... on BulkUpdateInventoryFailure { ${REFUSED_ITEMS} }
  }
}`;

const CREATE_SECOND_CHANCE_LISTING_MUTATION = `
mutation CreateSecondChanceListing($input: CreateSecondChanceListingInput!) {
  createSecondChanceListing(input: $input) {
    __typename
    ... on CreateSecondChanceListingSuccess { ${LISTING_IDS} ${WARNINGS} }
    ... on CreateSecondChanceListingValidationSuccess { ${LISTING_IDS} ${WARNINGS} }
    ... on CreateSecondChanceListingValidationError { ${VIOLATIONS_AND_WARNINGS} }
  }
}`;

const operationModeField = choice(['VALIDATE', 'EXECUTE']).describe(
  'VALIDATE only checks the request and changes nothing. EXECUTE does it. Validate first, show the seller the result, and execute after the seller says yes.',
);

const listingIdentifierFields = {
  listingId: string()
    .optional()
    .describe('The eBay listing ID. Give this or sku.'),
  sku: string()
    .optional()
    .describe("The seller's own SKU of the listing. Give this or listingId."),
};

const marketplaceField = string()
  .min(1)
  .describe('The marketplace of the listing, such as EBAY_US.');

const inventoryUpdateFields = object({
  ...listingIdentifierFields,
  fixedPrice: string()
    .optional()
    .describe(
      'The new price in the currency of the listing, such as 19.99. Leave it out to keep the price.',
    ),
  availableQuantity: int()
    .min(0)
    .optional()
    .describe('The new quantity for sale. Leave it out to keep the quantity.'),
});

export function registerExistingListingTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/develop/api/sell/listing#sell-listing-mutation-updatelisting */
  server.registerTool(
    'ebay_update_listing',
    {
      description:
        "Checks or changes an active or scheduled listing with eBay's newer Listing API. Send only what changes, but send every list in full: a new imageUrls or aspects list replaces the old one. For price and quantity alone, use ebay_bulk_update_inventory. Needs the sell.listing scope.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        ...listingIdentifierFields,
        marketplace: marketplaceField,
        changes: looseObject({}).describe(
          'The changed parts of eBay UpdateListingInput: product, listingTerms, listingItems or listingVariations. Example: {"product": {"title": "New title"}}.',
        ),
        operationMode: operationModeField,
      }),
    },
    async function updateListing({
      listingId,
      sku,
      marketplace,
      changes,
      operationMode,
    }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'updateListing',
        query: UPDATE_LISTING_MUTATION,
        input: {
          ...changes,
          listingIdentifier: { listingId, sku },
          marketplace,
          options: { operationMode },
        },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/listing#sell-listing-mutation-relistlisting */
  server.registerTool(
    'ebay_relist_listing',
    {
      description:
        "Checks or relists an ended listing with eBay's newer Listing API. The relisted item gets a new listing ID and may cost a fee. If a call times out, look for the new listing before trying again, so it is not listed twice. Needs the sell.listing scope.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        ...listingIdentifierFields,
        marketplace: marketplaceField,
        changes: looseObject({})
          .optional()
          .describe(
            'What to change while relisting, from eBay RelistListingInput: product, listingTerms, listingItems or listingVariations. Lists replace the old ones in full. Leave it out to relist as it was.',
          ),
        operationMode: operationModeField,
      }),
    },
    async function relistListing({
      listingId,
      sku,
      marketplace,
      changes,
      operationMode,
    }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'relistListing',
        query: RELIST_LISTING_MUTATION,
        input: {
          ...changes,
          listingIdentifier: { listingId, sku },
          marketplace,
          idempotencyKey: createIdempotencyKey(),
          options: { operationMode },
        },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/listing#sell-listing-mutation-endlisting */
  server.registerTool(
    'ebay_listing_end_listing',
    {
      description:
        "Ends an active listing now with eBay's newer Listing API. It has no check mode, so ask the seller first. ebay_end_listing does the same with the older Trading API. Needs the sell.listing scope.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        ...listingIdentifierFields,
        endListingReason: choice([
          'END_AUCTION_AND_SELL',
          'END_ITEM_ON_ZERO_QUANTITY',
          'ERROR_IN_LISTING',
          'ERROR_IN_PRICE',
          'LOST',
          'NOT_AVAILABLE',
          'SOLD_VEHICLE',
        ]).describe('Why the listing ends early.'),
      }),
    },
    async function endListing({ listingId, sku, endListingReason }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'endListing',
        query: END_LISTING_MUTATION,
        input: { listingIdentifier: { listingId, sku }, endListingReason },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/listing#sell-listing-mutation-bulkupdateinventory */
  server.registerTool(
    'ebay_bulk_update_inventory',
    {
      description:
        'Changes the price, the quantity or both for up to 4 items in live fixed price listings, right away. eBay may accept some items and refuse others: check both successes and failures. Needs the sell.listing scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        inventoryUpdates: array(inventoryUpdateFields)
          .min(1)
          .max(MAX_ITEMS_PER_INVENTORY_UPDATE)
          .describe(
            'One entry per item. An item inside a listing with variations needs its sku.',
          ),
      }),
    },
    async function bulkUpdateInventory({ inventoryUpdates }) {
      const inventory = inventoryUpdates.map(function toEbayInventory({
        listingId,
        sku,
        fixedPrice,
        availableQuantity,
      }) {
        return {
          listingItemIdentifier: { listingId, sku },
          fixedPrice,
          availableQuantity,
        };
      });

      const ebayReply = await client.sendGraphqlCall({
        operationName: 'bulkUpdateInventory',
        query: BULK_UPDATE_INVENTORY_MUTATION,
        input: { inventory },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/listing#sell-listing-mutation-createsecondchancelisting */
  server.registerTool(
    'ebay_create_second_chance_listing',
    {
      description:
        'Checks or sends a Second Chance Offer: a private listing for a bidder who did not win an auction that ended recently. Needs the sell.listing scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        ...listingIdentifierFields,
        marketplace: marketplaceField,
        recipientUserId: string()
          .min(1)
          .describe('The eBay user ID of the bidder who gets the offer.'),
        listingDuration: choice([
          'DAYS_1',
          'DAYS_3',
          'DAYS_5',
          'DAYS_7',
        ]).describe('How long the bidder can accept.'),
        fixedPrice: string()
          .optional()
          .describe(
            "Only for vehicles and other costly items whose reserve price was not met. Otherwise eBay uses the bidder's highest bid.",
          ),
        sellerMessage: string()
          .optional()
          .describe('A plain text note to the bidder.'),
        operationMode: operationModeField,
      }),
    },
    async function createSecondChanceListing({
      listingId,
      sku,
      marketplace,
      recipientUserId,
      listingDuration,
      fixedPrice,
      sellerMessage,
      operationMode,
    }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'createSecondChanceListing',
        query: CREATE_SECOND_CHANCE_LISTING_MUTATION,
        input: {
          listingIdentifier: { listingId, sku },
          marketplace,
          recipientUserId,
          listingTerms: { listingDuration, fixedPrice },
          sellerMessage,
          options: { operationMode },
        },
      });

      return createToolReply(ebayReply);
    },
  );
}
