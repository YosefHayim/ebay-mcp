import { DIGITS, hasOnlyCharacters, LOWERCASE_LETTERS } from '../characters.js';

/** The scope of the application token for public calls, such as Buy Browse search. */
export const BASE_APPLICATION_SCOPE = 'https://api.ebay.com/oauth/api_scope';

/** Every eBay scope except the base one starts with one of these. */
const SCOPE_PREFIXES = [
  'https://api.ebay.com/oauth/api_scope/',
  'https://api.ebay.com/oauth/scope/',
];
const SCOPE_NAME_CHARACTERS = `${LOWERCASE_LETTERS}${DIGITS}._-`;

export function isEbayScope(scope: string): boolean {
  if (scope == BASE_APPLICATION_SCOPE) {
    return true;
  }

  const scopePrefix = SCOPE_PREFIXES.find(function startsScope(prefix) {
    return scope.startsWith(prefix);
  });

  if (scopePrefix == null) {
    return false;
  }

  const scopeName = scope.slice(scopePrefix.length);
  return scopeName != '' && hasOnlyCharacters(scopeName, SCOPE_NAME_CHARACTERS);
}

// Application token scopes for Limited Release APIs. eBay grants each one to an app only after approval,
// so each gets its own token: a refused scope then fails only its own tools.
export const BUY_ITEM_BULK_SCOPE =
  'https://api.ebay.com/oauth/api_scope/buy.item.bulk';
export const BUY_DEAL_SCOPE = 'https://api.ebay.com/oauth/api_scope/buy.deal';
export const BUY_MARKETING_SCOPE =
  'https://api.ebay.com/oauth/api_scope/buy.marketing';
export const BUY_SIMILAR_ITEMS_SCOPE =
  'https://api.ebay.com/oauth/api_scope/buy.marketing.similaritems';
export const BUY_ITEM_FEED_SCOPE =
  'https://api.ebay.com/oauth/api_scope/buy.item.feed';
export const BUY_MARKETPLACE_INSIGHTS_SCOPE =
  'https://api.ebay.com/oauth/api_scope/buy.marketplace.insights';
export const BUY_GUEST_ORDER_SCOPE =
  'https://api.ebay.com/oauth/api_scope/buy.guest.order';
export const SELL_LEADS_SCOPE =
  'https://api.ebay.com/oauth/api_scope/sell.leads';

/**
 * The scopes `ebay-mcp login` asks the seller to grant, unless EBAY_OAUTH_SCOPES lists others.
 * @see https://developer.ebay.com/api-docs/static/oauth-scopes.html
 */
export const PRODUCTION_SCOPES = [
  'https://api.ebay.com/oauth/api_scope',
  'https://api.ebay.com/oauth/api_scope/sell.marketing.readonly',
  'https://api.ebay.com/oauth/api_scope/sell.marketing',
  'https://api.ebay.com/oauth/api_scope/sell.inventory.readonly',
  'https://api.ebay.com/oauth/api_scope/sell.inventory',
  'https://api.ebay.com/oauth/api_scope/sell.account.readonly',
  'https://api.ebay.com/oauth/api_scope/sell.account',
  'https://api.ebay.com/oauth/api_scope/sell.fulfillment.readonly',
  'https://api.ebay.com/oauth/api_scope/sell.fulfillment',
  'https://api.ebay.com/oauth/api_scope/sell.analytics.readonly',
  'https://api.ebay.com/oauth/api_scope/sell.finances',
  'https://api.ebay.com/oauth/api_scope/sell.payment.dispute',
  'https://api.ebay.com/oauth/api_scope/commerce.identity.readonly',
  'https://api.ebay.com/oauth/api_scope/sell.reputation',
  'https://api.ebay.com/oauth/api_scope/sell.reputation.readonly',
  'https://api.ebay.com/oauth/api_scope/commerce.notification.subscription',
  'https://api.ebay.com/oauth/api_scope/commerce.notification.subscription.readonly',
  'https://api.ebay.com/oauth/api_scope/sell.stores',
  'https://api.ebay.com/oauth/api_scope/sell.stores.readonly',
  'https://api.ebay.com/oauth/scope/sell.edelivery',
  'https://api.ebay.com/oauth/api_scope/commerce.vero',
  'https://api.ebay.com/oauth/api_scope/sell.inventory.mapping',
  'https://api.ebay.com/oauth/api_scope/commerce.message',
  'https://api.ebay.com/oauth/api_scope/commerce.feedback',
  'https://api.ebay.com/oauth/api_scope/commerce.shipping',
  'https://api.ebay.com/oauth/api_scope/commerce.feedback.readonly',
];

export const SANDBOX_SCOPES = [
  'https://api.ebay.com/oauth/api_scope',
  'https://api.ebay.com/oauth/api_scope/buy.order.readonly',
  'https://api.ebay.com/oauth/api_scope/buy.guest.order',
  'https://api.ebay.com/oauth/api_scope/sell.marketing.readonly',
  'https://api.ebay.com/oauth/api_scope/sell.marketing',
  'https://api.ebay.com/oauth/api_scope/sell.inventory.readonly',
  'https://api.ebay.com/oauth/api_scope/sell.inventory',
  'https://api.ebay.com/oauth/api_scope/sell.account.readonly',
  'https://api.ebay.com/oauth/api_scope/sell.account',
  'https://api.ebay.com/oauth/api_scope/sell.fulfillment.readonly',
  'https://api.ebay.com/oauth/api_scope/sell.fulfillment',
  'https://api.ebay.com/oauth/api_scope/sell.analytics.readonly',
  'https://api.ebay.com/oauth/api_scope/sell.marketplace.insights.readonly',
  'https://api.ebay.com/oauth/api_scope/commerce.catalog.readonly',
  'https://api.ebay.com/oauth/api_scope/buy.shopping.cart',
  'https://api.ebay.com/oauth/api_scope/buy.offer.auction',
  'https://api.ebay.com/oauth/api_scope/commerce.identity.readonly',
  'https://api.ebay.com/oauth/api_scope/commerce.identity.email.readonly',
  'https://api.ebay.com/oauth/api_scope/commerce.identity.phone.readonly',
  'https://api.ebay.com/oauth/api_scope/commerce.identity.address.readonly',
  'https://api.ebay.com/oauth/api_scope/commerce.identity.name.readonly',
  'https://api.ebay.com/oauth/api_scope/commerce.identity.status.readonly',
  'https://api.ebay.com/oauth/api_scope/sell.finances',
  'https://api.ebay.com/oauth/api_scope/sell.payment.dispute',
  'https://api.ebay.com/oauth/api_scope/sell.item.draft',
  'https://api.ebay.com/oauth/api_scope/sell.item',
  'https://api.ebay.com/oauth/api_scope/sell.reputation',
  'https://api.ebay.com/oauth/api_scope/sell.reputation.readonly',
  'https://api.ebay.com/oauth/api_scope/commerce.notification.subscription',
  'https://api.ebay.com/oauth/api_scope/commerce.notification.subscription.readonly',
  'https://api.ebay.com/oauth/api_scope/sell.stores',
  'https://api.ebay.com/oauth/api_scope/sell.stores.readonly',
  'https://api.ebay.com/oauth/api_scope/commerce.vero',
  'https://api.ebay.com/oauth/api_scope/commerce.feedback',
  'https://api.ebay.com/oauth/api_scope/sell.inventory.mapping',
  // Only here for now: one scope a production app lacks makes eBay refuse the whole sign-in.
  'https://api.ebay.com/oauth/api_scope/sell.listing',
];
