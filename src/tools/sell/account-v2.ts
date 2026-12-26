import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';

const ACCOUNT_V2_API_PATH = '/sell/account/v2';

function registerRateTableTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/sell/account/v2/resources/rate_table/methods/getRateTable */
  server.registerTool(
    'ebay_get_rate_table',
    {
      description:
        'This method retrieves an existing rate table identified by the rate_table_id path parameter.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        rateTableId: string()
          .min(1)
          .describe(
            'This path parameter is the unique identifier for the shipping rate table to retrieve.',
          ),
      }),
    },
    async function getRateTable({ rateTableId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ACCOUNT_V2_API_PATH}/rate_table/${encodeURIComponent(rateTableId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/v2/resources/rate_table/methods/updateShippingCost */
  server.registerTool(
    'ebay_update_shipping_cost',
    {
      description:
        'This method allows sellers to update shippingCost and/or additionalCost information for an existing shipping rate table identified by the rate_table_id path parameter.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        rateTableId: string()
          .min(1)
          .describe(
            'This path parameter is the unique identifier for the shipping rate table for which shipping costs will be updated.',
          ),
        rateTableUpdate: looseObject({})
          .optional()
          .describe(
            'eBay RateTableUpdate, such as {"rates": [{"rateId": "<rateId from the rate table>", "shippingCost": {"currency": "USD", "value": "5.00"}}]}.',
          ),
      }),
    },
    async function updateShippingCost({ rateTableId, rateTableUpdate }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${ACCOUNT_V2_API_PATH}/rate_table/${encodeURIComponent(rateTableId)}/update_shipping_cost`,
        tokenKind: 'user',
        document: rateTableUpdate,
      });
      return createToolReply(ebayReply);
    },
  );
}

function registerPayoutSettingsTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/account/v2/resources/payout_settings/methods/getPayoutSettings */
  server.registerTool(
    'ebay_get_payout_settings',
    {
      description:
        "Returns the seller's two payout accounts, with the ID, type, status and payout percentage of each. Splitting payouts is only for mainland China sellers.",
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function getPayoutSettings() {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ACCOUNT_V2_API_PATH}/payout_settings`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/v2/resources/payout_settings/methods/updatePayoutPercentage */
  server.registerTool(
    'ebay_update_payout_percentage',
    {
      description:
        'Sets how payouts are split between a bank account and a Payoneer account. The percentages must add up to 100. Get the instrumentId of each from ebay_get_payout_settings. Only for mainland China sellers.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        updatePayoutPercentageRequest: looseObject({})
          .optional()
          .describe(
            'eBay UpdatePayoutPercentageRequest. Percentages must add up to 100. Such as {"payoutInstruments": [{"instrumentId": "<id 1>", "payoutPercentage": "70"}, {"instrumentId": "<id 2>", "payoutPercentage": "30"}]}.',
          ),
      }),
    },
    async function updatePayoutPercentage({ updatePayoutPercentageRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${ACCOUNT_V2_API_PATH}/payout_settings/update_percentage`,
        tokenKind: 'user',
        document: updatePayoutPercentageRequest,
      });
      return createToolReply(ebayReply);
    },
  );
}

function registerCombinedShippingRulesTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/account/v2/resources/combined_shipping_rules/methods/createCalculatedShippingRules */
  server.registerTool(
    'ebay_create_calculated_shipping_rules',
    {
      description:
        'This method creates or registers calculated shipping rules that determine combined shipping costs based on weight, item count, or cost parameters for an authenticated seller.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        createCalculatedShippingRulesRequest: looseObject({})
          .optional()
          .describe(
            'eBay CreateCalculatedShippingRulesRequest, such as {"calculatedHandlingRule": {"orderHandlingAmount": {"currency": "USD", "value": "2.00"}}}.',
          ),
      }),
    },
    async function createCalculatedShippingRules({
      createCalculatedShippingRulesRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${ACCOUNT_V2_API_PATH}/combined_shipping_rules/create_calculated_shipping_rules`,
        tokenKind: 'user',
        document: createCalculatedShippingRulesRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/v2/resources/combined_shipping_rules/methods/createFlatShippingRules */
  server.registerTool(
    'ebay_create_flat_shipping_rules',
    {
      description:
        'This method is used to create fixed-rate (flat) shipping rules that apply standard combined shipping costs for a seller’s listings.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        createFlatShippingRulesRequest: looseObject({})
          .optional()
          .describe(
            'eBay CreateFlatShippingRulesRequest, such as {"flatShippingRule": {"combinedShippingRules": [{"combinedShippingRuleName": "Extra items", "eachAdditionalAmount": {"currency": "USD", "value": "1.00"}}]}}.',
          ),
      }),
    },
    async function createFlatShippingRules({ createFlatShippingRulesRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${ACCOUNT_V2_API_PATH}/combined_shipping_rules/create_flat_shipping_rules`,
        tokenKind: 'user',
        document: createFlatShippingRulesRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/v2/resources/combined_shipping_rules/methods/createPromotionalShippingRule */
  server.registerTool(
    'ebay_create_promotional_shipping_rule',
    {
      description:
        'This method defines promotional shipping rules such as discounts or free-shipping thresholds, configurable by marketplace for the seller.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        createPromotionalShippingRuleRequest: looseObject({})
          .optional()
          .describe(
            'eBay CreatePromotionalShippingRuleRequest, such as {"promotionalShippingRule": {"itemCount": 3, "shippingCost": {"currency": "USD", "value": "5.00"}}}.',
          ),
      }),
    },
    async function createPromotionalShippingRule({
      createPromotionalShippingRuleRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${ACCOUNT_V2_API_PATH}/combined_shipping_rules/create_promotional_shipping_rule`,
        tokenKind: 'user',
        document: createPromotionalShippingRuleRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/v2/resources/combined_shipping_rules/methods/getCombinedShippingRules */
  server.registerTool(
    'ebay_get_combined_shipping_rules',
    {
      description:
        'This method retrieves all existing combined shipping rule configurations defined by the authenticated seller, including calculated, flat, and promotional types.',
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function getCombinedShippingRules() {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ACCOUNT_V2_API_PATH}/combined_shipping_rules`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/v2/resources/combined_shipping_rules/methods/updateCalculatedShippingRules */
  server.registerTool(
    'ebay_update_calculated_shipping_rules',
    {
      description:
        'This method updates previously defined calculated shipping rules to modify discount percentages, weight offsets, or amount parameters for the seller.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        updateCalculatedShippingRulesRequest: looseObject({})
          .optional()
          .describe(
            'eBay UpdateCalculatedShippingRulesRequest, such as {"calculatedShippingRule": {"combinedShippingRules": [{"combinedShippingRuleId": "<id>", "eachAdditionalPercentOffShippingCost": 10}]}}.',
          ),
      }),
    },
    async function updateCalculatedShippingRules({
      updateCalculatedShippingRulesRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${ACCOUNT_V2_API_PATH}/combined_shipping_rules/update_calculated_shipping_rules`,
        tokenKind: 'user',
        document: updateCalculatedShippingRulesRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/v2/resources/combined_shipping_rules/methods/updateCombinedPayments */
  server.registerTool(
    'ebay_update_combined_payments',
    {
      description:
        'This method configures or modifies combined payment settings that determine how unpaid orders can be merged for a single invoice within a defined duration for the seller.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        updateCombinedPaymentsRequest: looseObject({})
          .optional()
          .describe(
            'eBay UpdateCombinedPaymentsRequest, such as {"combinedDuration": "<CombinedPaymentPeriodEnum value>"}.',
          ),
      }),
    },
    async function updateCombinedPayments({ updateCombinedPaymentsRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${ACCOUNT_V2_API_PATH}/combined_shipping_rules/update_combined_payments`,
        tokenKind: 'user',
        document: updateCombinedPaymentsRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/v2/resources/combined_shipping_rules/methods/updateFlatShippingRules */
  server.registerTool(
    'ebay_update_flat_shipping_rules',
    {
      description: 'This method updates existing shipping rules.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        updateFlatShippingRulesRequest: looseObject({})
          .optional()
          .describe(
            'eBay UpdateFlatShippingRulesRequest, such as {"flatShippingRule": {"combinedShippingRules": [{"combinedShippingRuleId": "<id>", "eachAdditionalAmount": {"currency": "USD", "value": "1.00"}}]}}.',
          ),
      }),
    },
    async function updateFlatShippingRules({ updateFlatShippingRulesRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${ACCOUNT_V2_API_PATH}/combined_shipping_rules/update_flat_shipping_rules`,
        tokenKind: 'user',
        document: updateFlatShippingRulesRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/v2/resources/combined_shipping_rules/methods/updatePromotionalShippingRule */
  server.registerTool(
    'ebay_update_promotional_shipping_rule',
    {
      description:
        'This method updates an existing promotional shipping rule to adjust discount thresholds, eligibility criteria, or duration for the seller.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        updatePromotionalShippingRuleRequest: looseObject({})
          .optional()
          .describe(
            'eBay UpdatePromotionalShippingRuleRequest, such as {"promotionalShippingRule": {"itemCount": 3, "shippingCost": {"currency": "USD", "value": "5.00"}}}.',
          ),
      }),
    },
    async function updatePromotionalShippingRule({
      updatePromotionalShippingRuleRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${ACCOUNT_V2_API_PATH}/combined_shipping_rules/update_promotional_shipping_rule`,
        tokenKind: 'user',
        document: updatePromotionalShippingRuleRequest,
      });
      return createToolReply(ebayReply);
    },
  );
}

function registerUserPreferencesTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/account/v2/resources/user_preferences/methods/getUserPreferences */
  server.registerTool(
    'ebay_get_user_preferences',
    {
      description:
        "This method retrieves the seller's preferences for a specific eBay marketplace, such as combined payment preferences, same-day shipping cutoff time, excluded shipping locations, and opt-in status for Business Policies…",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        fieldgroups: string()
          .optional()
          .describe(
            'The fieldgroups query parameter specifies the type of seller preferences to retrieve.',
          ),
      }),
    },
    async function getUserPreferences({ fieldgroups }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ACCOUNT_V2_API_PATH}/user_preferences`,
        tokenKind: 'user',
        query: { fieldgroups },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/v2/resources/user_preferences/methods/setUserPreferences */
  server.registerTool(
    'ebay_set_user_preferences',
    {
      description:
        'This method is used to modify one or more preferences for a seller on a specific marketplace.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        setUserPreferencesRequest: looseObject({})
          .optional()
          .describe(
            'eBay SetUserPreferencesRequest. Send only what changes, such as {"dispatchCutoffTimePreference": {"cutoffTime": "14:00:00.000Z"}}.',
          ),
      }),
    },
    async function setUserPreferences({ setUserPreferencesRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'PATCH',
        path: `${ACCOUNT_V2_API_PATH}/user_preferences`,
        tokenKind: 'user',
        document: setUserPreferencesRequest,
      });
      return createToolReply(ebayReply);
    },
  );
}

export function registerSellAccountV2Tools(
  server: McpServer,
  client: EbayClient,
): void {
  registerRateTableTools(server, client);
  registerPayoutSettingsTools(server, client);
  registerCombinedShippingRulesTools(server, client);
  registerUserPreferencesTools(server, client);
}
