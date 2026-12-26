import type { TradingCallExample } from './trading-call-example.js';

const SECOND_CHANCE_ARGUMENTS = {
  itemId: '110553286797',
  recipientBidderUserId: 'bidder1',
  duration: 'Days_3',
  buyItNowPrice: { amount: '25.00', currency: 'USD' },
  sellerMessage: 'Still interested?',
};

const SECOND_CHANCE_FIELDS = {
  ItemID: '110553286797',
  RecipientBidderUserID: 'bidder1',
  Duration: 'Days_3',
  BuyItNowPrice: { '#text': '25.00', '@_currencyID': 'USD' },
  SellerMessage: 'Still interested?',
};

export const TRADING_LISTING_CALLS: TradingCallExample[] = [
  {
    toolName: 'ebay_add_items',
    toolArguments: { items: [{ Title: 'Lens' }, { Title: 'Camera' }] },
    callName: 'AddItems',
    sentFields: {
      AddItemRequestContainer: [
        { MessageID: '1', Item: { Title: 'Lens' } },
        { MessageID: '2', Item: { Title: 'Camera' } },
      ],
    },
  },
  {
    toolName: 'ebay_add_second_chance_item',
    toolArguments: SECOND_CHANCE_ARGUMENTS,
    callName: 'AddSecondChanceItem',
    sentFields: SECOND_CHANCE_FIELDS,
  },
  {
    toolName: 'ebay_verify_add_second_chance_item',
    toolArguments: SECOND_CHANCE_ARGUMENTS,
    callName: 'VerifyAddSecondChanceItem',
    sentFields: SECOND_CHANCE_FIELDS,
  },
  {
    toolName: 'ebay_verify_relist_item',
    toolArguments: {
      itemId: '110553286797',
      listing: { Quantity: 2 },
      deletedFields: ['Item.SubTitle'],
    },
    callName: 'VerifyRelistItem',
    sentFields: {
      Item: { Quantity: '2', ItemID: '110553286797' },
      DeletedField: 'Item.SubTitle',
    },
  },
  {
    toolName: 'ebay_add_to_item_description',
    toolArguments: { itemId: '110553286797', description: 'Ships Monday.' },
    callName: 'AddToItemDescription',
    sentFields: { ItemID: '110553286797', Description: 'Ships Monday.' },
  },
  {
    toolName: 'ebay_end_items',
    toolArguments: {
      listings: [
        { itemId: '110553286797', endingReason: 'NotAvailable' },
        { itemId: '110553286798', endingReason: 'Incorrect' },
      ],
    },
    callName: 'EndItems',
    sentFields: {
      EndItemRequestContainer: [
        {
          MessageID: '110553286797',
          ItemID: '110553286797',
          EndingReason: 'NotAvailable',
        },
        {
          MessageID: '110553286798',
          ItemID: '110553286798',
          EndingReason: 'Incorrect',
        },
      ],
    },
  },
  {
    toolName: 'ebay_revise_inventory_status',
    toolArguments: {
      changes: [
        {
          itemId: '110553286797',
          sku: 'LENS-1',
          startPrice: { amount: '19.99', currency: 'USD' },
          quantity: 3,
        },
      ],
    },
    callName: 'ReviseInventoryStatus',
    sentFields: {
      InventoryStatus: {
        ItemID: '110553286797',
        SKU: 'LENS-1',
        StartPrice: { '#text': '19.99', '@_currencyID': 'USD' },
        Quantity: '3',
      },
    },
  },
  {
    toolName: 'ebay_get_seller_events',
    toolArguments: {
      startTimeFrom: '2026-01-01T00:00:00.000Z',
      startTimeTo: '2026-01-02T00:00:00.000Z',
      endTimeFrom: '2026-01-03T00:00:00.000Z',
      endTimeTo: '2026-01-04T00:00:00.000Z',
      modTimeFrom: '2026-01-05T00:00:00.000Z',
      modTimeTo: '2026-01-06T00:00:00.000Z',
      newItemFilter: true,
      includeWatchCount: true,
      includeVariationSpecifics: true,
      hideVariations: false,
    },
    callName: 'GetSellerEvents',
    sentFields: {
      StartTimeFrom: '2026-01-01T00:00:00.000Z',
      StartTimeTo: '2026-01-02T00:00:00.000Z',
      EndTimeFrom: '2026-01-03T00:00:00.000Z',
      EndTimeTo: '2026-01-04T00:00:00.000Z',
      ModTimeFrom: '2026-01-05T00:00:00.000Z',
      ModTimeTo: '2026-01-06T00:00:00.000Z',
      NewItemFilter: 'true',
      IncludeWatchCount: 'true',
      IncludeVariationSpecifics: 'true',
      HideVariations: 'false',
    },
  },
  {
    toolName: 'ebay_upload_site_hosted_pictures',
    toolArguments: {
      externalPictureUrl: 'https://example.com/lens.jpg',
      pictureName: 'Lens',
      pictureSet: 'Supersize',
      pictureUploadPolicy: 'Add',
    },
    callName: 'UploadSiteHostedPictures',
    sentFields: {
      ExternalPictureURL: 'https://example.com/lens.jpg',
      PictureName: 'Lens',
      PictureSet: 'Supersize',
      PictureUploadPolicy: 'Add',
    },
  },
  {
    toolName: 'ebay_get_ebay_details',
    toolArguments: { detailNames: ['ShippingCarrierDetails', 'SiteDetails'] },
    callName: 'GeteBayDetails',
    sentFields: { DetailName: ['ShippingCarrierDetails', 'SiteDetails'] },
  },
  {
    toolName: 'ebay_get_description_templates',
    toolArguments: {
      categoryId: '31388',
      lastModifiedTime: '2026-01-01T00:00:00.000Z',
      motorVehicles: false,
    },
    callName: 'GetDescriptionTemplates',
    sentFields: {
      CategoryID: '31388',
      LastModifiedTime: '2026-01-01T00:00:00.000Z',
      MotorVehicles: 'false',
    },
  },
  {
    toolName: 'ebay_get_item_shipping',
    toolArguments: {
      itemId: '110553286797',
      quantitySold: 2,
      destinationPostalCode: '95125',
      destinationCountryCode: 'US',
    },
    callName: 'GetItemShipping',
    sentFields: {
      ItemID: '110553286797',
      QuantitySold: '2',
      DestinationPostalCode: '95125',
      DestinationCountryCode: 'US',
    },
  },
  {
    toolName: 'ebay_trading_get_store',
    toolArguments: {
      categoryStructureOnly: true,
      rootCategoryId: '12',
      levelLimit: 2,
      userId: 'seller1',
    },
    callName: 'GetStore',
    sentFields: {
      CategoryStructureOnly: 'true',
      RootCategoryID: '12',
      LevelLimit: '2',
      UserID: 'seller1',
    },
  },
  {
    toolName: 'ebay_get_store_category_update_status',
    toolArguments: { taskId: '456' },
    callName: 'GetStoreCategoryUpdateStatus',
    sentFields: { TaskID: '456' },
  },
  {
    toolName: 'ebay_set_store_categories',
    toolArguments: {
      action: 'Move',
      categories: [{ CategoryID: '12' }],
      destinationParentCategoryId: '-999',
      itemDestinationCategoryId: '34',
    },
    callName: 'SetStoreCategories',
    sentFields: {
      Action: 'Move',
      ItemDestinationCategoryID: '34',
      DestinationParentCategoryID: '-999',
      StoreCategories: { CustomCategory: { CategoryID: '12' } },
    },
  },
  {
    toolName: 'ebay_get_ad_format_leads',
    toolArguments: {
      itemId: '110553286797',
      status: 'Unanswered',
      includeMemberMessages: true,
      startCreationTime: '2026-01-01T00:00:00.000Z',
      endCreationTime: '2026-01-02T00:00:00.000Z',
    },
    callName: 'GetAdFormatLeads',
    sentFields: {
      ItemID: '110553286797',
      Status: 'Unanswered',
      IncludeMemberMessages: 'true',
      StartCreationTime: '2026-01-01T00:00:00.000Z',
      EndCreationTime: '2026-01-02T00:00:00.000Z',
    },
  },
  {
    toolName: 'ebay_get_all_bidders',
    toolArguments: {
      itemId: '110553286797',
      callMode: 'ViewAll',
      includeBiddingSummary: true,
    },
    callName: 'GetAllBidders',
    sentFields: {
      ItemID: '110553286797',
      CallMode: 'ViewAll',
      IncludeBiddingSummary: 'true',
    },
  },
];
