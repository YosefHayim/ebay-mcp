/** Every seller action sent through eBay's GraphQL API, with the exact input eBay must get. */
import { Kind, parse } from 'graphql';
import { expect } from 'vitest';

interface SellerAction {
  toolName: string;
  toolArguments: Record<string, unknown>;
  operationName: string;
  sentInput: Record<string, unknown>;
}

export const SELLER_ACTIONS: SellerAction[] = [
  {
    toolName: 'ebay_update_listing',
    toolArguments: {
      listingId: '110',
      marketplace: 'EBAY_US',
      changes: { product: { title: 'Seiko 5 watch' } },
      operationMode: 'EXECUTE',
    },
    operationName: 'updateListing',
    sentInput: {
      listingIdentifier: { listingId: '110' },
      marketplace: 'EBAY_US',
      product: { title: 'Seiko 5 watch' },
      options: { operationMode: 'EXECUTE' },
    },
  },
  {
    toolName: 'ebay_relist_listing',
    toolArguments: {
      sku: 'watch-1',
      marketplace: 'EBAY_US',
      changes: { product: { title: 'Seiko 5 watch' } },
      operationMode: 'VALIDATE',
    },
    operationName: 'relistListing',
    sentInput: {
      listingIdentifier: { sku: 'watch-1' },
      marketplace: 'EBAY_US',
      product: { title: 'Seiko 5 watch' },
      idempotencyKey: expect.any(String),
      options: { operationMode: 'VALIDATE' },
    },
  },
  {
    toolName: 'ebay_listing_end_listing',
    toolArguments: { listingId: '110', endListingReason: 'LOST' },
    operationName: 'endListing',
    sentInput: {
      listingIdentifier: { listingId: '110' },
      endListingReason: 'LOST',
    },
  },
  {
    toolName: 'ebay_bulk_update_inventory',
    toolArguments: {
      inventoryUpdates: [
        { listingId: '110', fixedPrice: '19.99' },
        { sku: 'red-large', availableQuantity: 0 },
      ],
    },
    operationName: 'bulkUpdateInventory',
    sentInput: {
      inventory: [
        { listingItemIdentifier: { listingId: '110' }, fixedPrice: '19.99' },
        { listingItemIdentifier: { sku: 'red-large' }, availableQuantity: 0 },
      ],
    },
  },
  {
    toolName: 'ebay_create_second_chance_listing',
    toolArguments: {
      listingId: '110',
      marketplace: 'EBAY_US',
      recipientUserId: 'bidder-2',
      listingDuration: 'DAYS_3',
      fixedPrice: '900.00',
      sellerMessage: 'It is yours if you want it',
      operationMode: 'VALIDATE',
    },
    operationName: 'createSecondChanceListing',
    sentInput: {
      listingIdentifier: { listingId: '110' },
      marketplace: 'EBAY_US',
      recipientUserId: 'bidder-2',
      listingTerms: { listingDuration: 'DAYS_3', fixedPrice: '900.00' },
      sellerMessage: 'It is yours if you want it',
      options: { operationMode: 'VALIDATE' },
    },
  },
  {
    toolName: 'ebay_accept_offer',
    toolArguments: { itemId: '110', offerId: '60', message: 'Thank you' },
    operationName: 'acceptOffer',
    sentInput: { itemId: '110', offerId: '60', message: 'Thank you' },
  },
  {
    toolName: 'ebay_counter_offer',
    toolArguments: {
      itemId: '110',
      offerId: '60',
      price: '45.00',
      currency: 'USD',
      quantity: 2,
      message: 'I can do this for two',
    },
    operationName: 'counterOffer',
    sentInput: {
      itemId: '110',
      offerId: '60',
      message: 'I can do this for two',
      proposedPrice: { value: '45.00', currency: 'USD' },
      quantity: 2,
    },
  },
  {
    toolName: 'ebay_decline_offer',
    toolArguments: { itemId: '110', offerId: '60', message: 'Too low' },
    operationName: 'declineOffer',
    sentInput: { itemId: '110', offerId: '60', message: 'Too low' },
  },
];

/** Lists what a GraphQL document asks eBay to do, such as "mutation endListing". */
export function listOperations(graphqlDocument: string): string[] {
  const { definitions } = parse(graphqlDocument);
  const operations: string[] = [];

  for (const definition of definitions) {
    if (definition.kind != Kind.OPERATION_DEFINITION) {
      continue;
    }

    for (const selection of definition.selectionSet.selections) {
      if (selection.kind == Kind.FIELD) {
        operations.push(`${definition.operation} ${selection.name.value}`);
      }
    }
  }

  return operations;
}
