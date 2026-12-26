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
  {
    toolName: 'ebay_approve_return',
    toolArguments: { returnId: '50', approvalNote: 'Please send it back' },
    operationName: 'approveReturn',
    sentInput: { returnId: '50', approvalNote: 'Please send it back' },
  },
  {
    toolName: 'ebay_decline_return',
    toolArguments: { returnId: '50', declinationNote: 'Final sale' },
    operationName: 'declineReturn',
    sentInput: { returnId: '50', declinationNote: 'Final sale' },
  },
  {
    toolName: 'ebay_attach_return_shipment_label',
    toolArguments: {
      returnId: '50',
      returnShipmentLabels: [
        { documentId: 'label-1', shippingCarrier: { carrierCode: 'UPS' } },
      ],
    },
    operationName: 'attachReturnShipmentLabel',
    sentInput: {
      returnId: '50',
      returnShipmentLabels: [
        { documentId: 'label-1', shippingCarrier: { carrierCode: 'UPS' } },
      ],
    },
  },
  {
    toolName: 'ebay_record_return_label_sent_offline',
    toolArguments: {
      returnId: '50',
      offlineReturnLabelChannel: 'RETURN_LABEL_IN_THE_BOX',
      trackings: [
        { trackingNumber: '1Z9', shippingCarrier: { carrierCode: 'UPS' } },
      ],
    },
    operationName: 'recordReturnLabelSentOffline',
    sentInput: {
      returnId: '50',
      offlineReturnLabelChannel: 'RETURN_LABEL_IN_THE_BOX',
      trackings: [
        { trackingNumber: '1Z9', shippingCarrier: { carrierCode: 'UPS' } },
      ],
    },
  },
  {
    toolName: 'ebay_provide_rma_number',
    toolArguments: {
      returnId: '50',
      rmaNumber: 'RMA7',
      rmaRequirementWaived: false,
    },
    operationName: 'provideRmaNumber',
    sentInput: {
      returnId: '50',
      rmaNumber: 'RMA7',
      rmaRequirementWaived: false,
    },
  },
  {
    toolName: 'ebay_record_return_received',
    toolArguments: { returnId: '50' },
    operationName: 'recordReturnReceived',
    sentInput: { returnId: '50' },
  },
  {
    toolName: 'ebay_process_return_refund',
    toolArguments: {
      returnId: '50',
      returnLineItemRefundWithholdings: [
        {
          returnLineItemId: '51',
          withholdPercentageOnItemPrice: 20,
          withholdReturnRefundReason: ['RETURNED_IN_USED_CONDITION'],
          withholdShippingCostFromRefund: false,
        },
      ],
    },
    operationName: 'processReturnRefund',
    sentInput: {
      returnId: '50',
      returnLineItemRefundWithholdings: [
        {
          returnLineItemId: '51',
          withholdPercentageOnItemPrice: 20,
          withholdReturnRefundReason: ['RETURNED_IN_USED_CONDITION'],
          withholdShippingCostFromRefund: false,
        },
      ],
    },
  },
  {
    toolName: 'ebay_propose_keep_item_with_partial_refund',
    toolArguments: {
      returnId: '50',
      keepItemPartialRefundTerms: [
        {
          returnLineItemId: '51',
          itemPriceRefundPercentage: 30,
          itemShippingPriceWaived: false,
        },
      ],
    },
    operationName: 'proposeKeepItemWithPartialRefund',
    sentInput: {
      returnId: '50',
      keepItemPartialRefundTerms: [
        {
          returnLineItemId: '51',
          itemPriceRefundPercentage: 30,
          itemShippingPriceWaived: false,
        },
      ],
    },
  },
  {
    toolName: 'ebay_send_return_message',
    toolArguments: { returnId: '50', message: 'We are looking into it' },
    operationName: 'sendReturnMessage',
    sentInput: { returnId: '50', message: 'We are looking into it' },
  },
  {
    toolName: 'ebay_submit_return_referral',
    toolArguments: { returnId: '50', referralReasonCode: 'EMPTY_BOX' },
    operationName: 'submitReturnReferral',
    sentInput: { returnId: '50', referralReasonCode: 'EMPTY_BOX' },
  },
  {
    toolName: 'ebay_update_seller_rma_preference',
    toolArguments: {
      listingMarketplace: 'EBAY_US',
      preferenceStatus: 'ENABLED',
    },
    operationName: 'updateSellerRmaPreference',
    sentInput: {
      listingMarketplace: 'EBAY_US',
      rmaPreference: { preferenceStatus: 'ENABLED' },
    },
  },
  {
    toolName: 'ebay_process_order_inquiry_refund',
    toolArguments: { inquiryId: '70' },
    operationName: 'processOrderInquiryRefund',
    sentInput: { inquiryId: '70' },
  },
  {
    toolName: 'ebay_provide_shipment_info_for_item_not_received_inquiry',
    toolArguments: {
      inquiryId: '70',
      trackings: [
        { trackingNumber: '1Z9', shippingCarrier: { carrierCode: 'UPS' } },
      ],
    },
    operationName: 'provideShipmentInfoForItemNotReceivedInquiry',
    sentInput: {
      inquiryId: '70',
      trackings: [
        { trackingNumber: '1Z9', shippingCarrier: { carrierCode: 'UPS' } },
      ],
    },
  },
  {
    toolName: 'ebay_send_order_inquiry_message',
    toolArguments: { inquiryId: '70', message: 'It is on its way' },
    operationName: 'sendOrderInquiryMessage',
    sentInput: { inquiryId: '70', message: 'It is on its way' },
  },
  {
    toolName: 'ebay_submit_order_inquiry_referral',
    toolArguments: { inquiryId: '70', referralReasonCode: 'NO_AGREEMENT' },
    operationName: 'submitOrderInquiryReferral',
    sentInput: { inquiryId: '70', referralReasonCode: 'NO_AGREEMENT' },
  },
  {
    toolName: 'ebay_approve_contract_cancellation',
    toolArguments: { cancellationId: '80', relistAllItems: true },
    operationName: 'approveContractCancellation',
    sentInput: { cancellationId: '80', relistAllItems: true },
  },
  {
    toolName: 'ebay_decline_contract_cancellation',
    toolArguments: {
      cancellationId: '80',
      fulfillmentDetails: {
        shippedAt: '2026-12-20T10:00:00Z',
        shipmentTrackingDetails: [
          { shipmentTrackingNumber: '1Z9', shippingCarrierCode: 'UPS' },
        ],
      },
    },
    operationName: 'declineContractCancellation',
    sentInput: {
      cancellationId: '80',
      fulfillmentDetails: {
        shippedAt: '2026-12-20T10:00:00Z',
        shipmentTrackingDetails: [
          { shipmentTrackingNumber: '1Z9', shippingCarrierCode: 'UPS' },
        ],
      },
    },
  },
  {
    toolName: 'ebay_create_order_cancellation',
    toolArguments: {
      orderId: '12-1',
      contractCancellationReason: 'OUT_OF_STOCK',
      relistAllItems: false,
    },
    operationName: 'createOrderCancellation',
    sentInput: {
      orderId: '12-1',
      contractCancellationReason: 'OUT_OF_STOCK',
      relistAllItems: false,
    },
  },
  {
    toolName: 'ebay_create_item_commitment_cancellation',
    toolArguments: {
      itemCommitmentId: '05-1',
      contractCancellationReason: 'UNPAID_CONTRACT',
      relistItem: true,
    },
    operationName: 'createItemCommitmentCancellation',
    sentInput: {
      itemCommitmentId: '05-1',
      contractCancellationReason: 'UNPAID_CONTRACT',
      relistItem: true,
    },
  },
  {
    toolName: 'ebay_create_purchase_quote_cancellation',
    toolArguments: {
      purchaseQuoteId: '18-1',
      contractCancellationReason: 'BUYER_REQUESTED',
      relistAllItems: true,
    },
    operationName: 'createPurchaseQuoteCancellation',
    sentInput: {
      purchaseQuoteId: '18-1',
      contractCancellationReason: 'BUYER_REQUESTED',
      relistAllItems: true,
    },
  },
  {
    toolName: 'ebay_mark_orders_paid',
    toolArguments: { orderIds: ['12-1', '12-2'] },
    operationName: 'markOrdersPaid',
    sentInput: { orderIds: ['12-1', '12-2'] },
  },
  {
    toolName: 'ebay_mark_item_commitments_paid',
    toolArguments: { itemCommitmentIds: ['05-1'] },
    operationName: 'markItemCommitmentsPaid',
    sentInput: { itemCommitmentIds: ['05-1'] },
  },
  {
    toolName: 'ebay_create_purchase_quote',
    toolArguments: {
      lineItems: [{ itemCommitmentId: '05-1' }, { itemCommitmentId: '05-2' }],
      logisticsOptions: {
        shipping: [
          {
            shippingServiceCode: 'USPSParcel',
            cost: { value: '12.99', currency: 'USD' },
          },
        ],
      },
      messageToBuyer: 'One invoice for both',
    },
    operationName: 'createPurchaseQuote',
    sentInput: {
      lineItems: [{ itemCommitmentId: '05-1' }, { itemCommitmentId: '05-2' }],
      logisticsOptions: {
        shipping: [
          {
            shippingServiceCode: 'USPSParcel',
            cost: { value: '12.99', currency: 'USD' },
          },
        ],
      },
      messageToBuyer: 'One invoice for both',
    },
  },
  {
    toolName: 'ebay_bulk_update_purchase_quotes',
    toolArguments: {
      updates: [
        {
          purchaseQuoteId: '18-1',
          total: { shippingDiscount: { value: '3.00', currency: 'USD' } },
        },
      ],
    },
    operationName: 'bulkUpdatePurchaseQuotes',
    sentInput: {
      updates: [
        {
          purchaseQuoteId: '18-1',
          total: { shippingDiscount: { value: '3.00', currency: 'USD' } },
        },
      ],
    },
  },
  {
    toolName: 'ebay_create_or_replace_user_note',
    toolArguments: { itemId: '110', userNote: 'Pack with care' },
    operationName: 'createOrReplaceUserNote',
    sentInput: { itemId: '110', userNote: 'Pack with care' },
  },
  {
    toolName: 'ebay_delete_user_note',
    toolArguments: { itemId: '110', orderLineItemId: '90' },
    operationName: 'deleteUserNote',
    sentInput: { itemId: '110', orderLineItemId: '90' },
  },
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
    toolName: 'ebay_append_seller_return_response_rule',
    toolArguments: {
      listingMarketplace: 'EBAY_US',
      name: 'cheap-returns',
      conditionSet: {
        operator: 'AND',
        ruleConditions: [
          { refundRangeCondition: { maxAmountInListingCurrency: '20.00' } },
        ],
      },
      responseStrategy: 'APPROVE_KEEP_THE_ITEM',
    },
    operationName: 'appendSellerReturnResponseRule',
    sentInput: {
      listingMarketplace: 'EBAY_US',
      name: 'cheap-returns',
      conditionSet: {
        operator: 'AND',
        ruleConditions: [
          { refundRangeCondition: { maxAmountInListingCurrency: '20.00' } },
        ],
      },
      responseStrategy: 'APPROVE_KEEP_THE_ITEM',
    },
  },
  {
    toolName: 'ebay_append_seller_return_to_address_rule',
    toolArguments: {
      listingMarketplace: 'EBAY_US',
      name: 'defects-to-repair',
      conditionSet: {
        operator: 'AND',
        ruleConditions: [
          { returnReasonCondition: { returnReasons: ['DEFECTIVE'] } },
        ],
      },
      addressRoute: {
        returnToAddressRoutingStrategy: 'RETURN_TO_SPECIFIC_ADDRESS',
        addressId: 'address-1',
      },
    },
    operationName: 'appendSellerReturnToAddressRule',
    sentInput: {
      listingMarketplace: 'EBAY_US',
      name: 'defects-to-repair',
      conditionSet: {
        operator: 'AND',
        ruleConditions: [
          { returnReasonCondition: { returnReasons: ['DEFECTIVE'] } },
        ],
      },
      addressRoute: {
        returnToAddressRoutingStrategy: 'RETURN_TO_SPECIFIC_ADDRESS',
        addressId: 'address-1',
      },
    },
  },
  {
    toolName: 'ebay_delete_seller_return_rule',
    toolArguments: { ruleId: '40' },
    operationName: 'deleteSellerReturnRule',
    sentInput: { ruleId: '40' },
  },
  {
    toolName: 'ebay_update_seller_return_response_rule_condition',
    toolArguments: {
      ruleId: '40',
      name: 'cheap-returns',
      conditionSet: {
        operator: 'AND',
        ruleConditions: [{ categoryCondition: { categoryIds: ['31387'] } }],
      },
    },
    operationName: 'updateSellerReturnResponseRuleCondition',
    sentInput: {
      ruleId: '40',
      name: 'cheap-returns',
      conditionSet: {
        operator: 'AND',
        ruleConditions: [{ categoryCondition: { categoryIds: ['31387'] } }],
      },
    },
  },
  {
    toolName: 'ebay_update_seller_return_response_rules_priorities',
    toolArguments: {
      listingMarketplace: 'EBAY_US',
      prioritizedRuleIds: ['41', '40'],
    },
    operationName: 'updateSellerReturnResponseRulesPriorities',
    sentInput: {
      listingMarketplace: 'EBAY_US',
      prioritizedRuleIds: ['41', '40'],
    },
  },
  {
    toolName: 'ebay_update_seller_return_rule_status',
    toolArguments: { ruleId: '40', status: 'DISABLED' },
    operationName: 'updateSellerReturnRuleStatus',
    sentInput: { ruleId: '40', status: 'DISABLED' },
  },
  {
    toolName: 'ebay_update_seller_return_to_address_rule_condition',
    toolArguments: {
      ruleId: '42',
      conditionSet: {
        operator: 'AND',
        ruleConditions: [{ categoryCondition: { categoryIds: ['31387'] } }],
      },
      addressRoute: {
        returnToAddressRoutingStrategy: 'RETURN_TO_ORIGINAL_SHIP_FROM_ADDRESS',
      },
    },
    operationName: 'updateSellerReturnToAddressRuleCondition',
    sentInput: {
      ruleId: '42',
      conditionSet: {
        operator: 'AND',
        ruleConditions: [{ categoryCondition: { categoryIds: ['31387'] } }],
      },
      addressRoute: {
        returnToAddressRoutingStrategy: 'RETURN_TO_ORIGINAL_SHIP_FROM_ADDRESS',
      },
    },
  },
  {
    toolName: 'ebay_update_seller_return_to_address_rules_priorities',
    toolArguments: {
      listingMarketplace: 'EBAY_US',
      prioritizedRuleIds: ['43', '42'],
    },
    operationName: 'updateSellerReturnToAddressRulesPriorities',
    sentInput: {
      listingMarketplace: 'EBAY_US',
      prioritizedRuleIds: ['43', '42'],
    },
  },
  {
    toolName: 'ebay_bulk_update_order_tags',
    toolArguments: {
      updates: [{ orderId: '12-1', action: 'ADD', tags: ['acknowledged'] }],
    },
    operationName: 'bulkUpdateOrderTags',
    sentInput: {
      updates: [{ orderId: '12-1', action: 'ADD', tags: ['acknowledged'] }],
    },
  },
  {
    toolName: 'ebay_bulk_update_item_commitment_tags',
    toolArguments: {
      itemCommitmentTagUpdates: [
        { itemCommitment: '05-1', action: 'DELETE', tags: ['acknowledged'] },
      ],
    },
    operationName: 'bulkUpdateItemCommitmentTags',
    sentInput: {
      itemCommitmentTagUpdates: [
        { itemCommitment: '05-1', action: 'DELETE', tags: ['acknowledged'] },
      ],
    },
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
