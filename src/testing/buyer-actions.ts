/** Every buyer action sent through eBay's GraphQL API, with the exact input eBay must get. */
import type { GraphqlAction } from './seller-actions.js';

export const BUYER_ACTIONS: GraphqlAction[] = [
  {
    toolName: 'ebay_add_to_watch_list',
    toolArguments: { itemsToAdd: [{ itemId: '110' }] },
    operationName: 'addToWatchList',
    sentInput: { itemsToAdd: [{ itemId: '110' }] },
  },
  {
    toolName: 'ebay_remove_from_watch_list',
    toolArguments: { itemsToRemove: [{ itemId: '110' }] },
    operationName: 'removeFromWatchList',
    sentInput: { itemsToRemove: [{ itemId: '110' }] },
  },
  {
    toolName: 'ebay_remove_all_from_watch_list',
    toolArguments: {},
    operationName: 'removeAllFromWatchList',
    sentInput: {},
  },
  {
    toolName: 'ebay_commit_to_purchase',
    toolArguments: {
      itemId: '110',
      price: '45.00',
      currency: 'USD',
      quantity: 2,
      userConsentReceived: true,
      userVerifiedAsAdult: true,
    },
    operationName: 'commitToPurchase',
    sentInput: {
      itemId: '110',
      price: { value: '45.00', currency: 'USD' },
      quantity: 2,
      userConsentReceived: true,
      userVerifiedAsAdult: true,
    },
  },
  {
    toolName: 'ebay_make_offer',
    toolArguments: {
      itemId: '110',
      price: '40.00',
      currency: 'USD',
      quantity: 2,
      message: 'Would you take this for two',
    },
    operationName: 'makeOffer',
    sentInput: {
      itemId: '110',
      proposedPrice: { value: '40.00', currency: 'USD' },
      quantity: 2,
      message: 'Would you take this for two',
    },
  },
  {
    toolName: 'ebay_request_purchase_quote',
    toolArguments: {
      lineItems: [{ itemCommitmentId: '05-1' }, { itemCommitmentId: '05-2' }],
      messageToSeller: 'One invoice please',
      shippingAddress: { postalCode: '78701', country: 'US' },
    },
    operationName: 'requestPurchaseQuote',
    sentInput: {
      lineItems: [{ itemCommitmentId: '05-1' }, { itemCommitmentId: '05-2' }],
      messageToSeller: 'One invoice please',
      shippingAddress: { postalCode: '78701', country: 'US' },
    },
  },
];
