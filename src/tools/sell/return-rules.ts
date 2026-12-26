import type { McpServer } from '@modelcontextprotocol/server';
import { array, enum as choice, looseObject, object, string } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';

const BUSINESS_ERROR = '... on BusinessError { errorCode errorMessage }';

const RULE = 'ruleId name priority status { code displayText }';

const RESPONSE_RULE = `${RULE} responseStrategy { code displayText }`;

const ADDRESS_RULE = `${RULE} addressRoutingStrategy { code displayText }`;

const CONDITION_ERRORS = `
    ... on ReturnRuleInvalidConditionsError { ruleConditionViolation { code displayMessage } }
    ... on ReturnRuleNameError { containsInvalidCharacters duplicateRuleName }`;

const PRIORITY_ERRORS = `
    ... on ReturnRuleDuplicateRuleIdsError { duplicateRuleIds }
    ... on ReturnRuleInvalidRuleIdsError { invalidRuleIds }
    ... on ReturnRuleMissingRuleIdsError { missingRuleIds }`;

const APPEND_RESPONSE_RULE_MUTATION = `
mutation AppendSellerReturnResponseRule($input: AppendSellerReturnResponseRuleInput!) {
  appendSellerReturnResponseRule(input: $input) {
    __typename
    ${BUSINESS_ERROR}
    ... on ReturnResponseRule { ${RESPONSE_RULE} }
    ... on ReturnRuleLimitExceededError { maxAllowed }
    ${CONDITION_ERRORS}
  }
}`;

const APPEND_RETURN_TO_ADDRESS_RULE_MUTATION = `
mutation AppendSellerReturnToAddressRule($input: AppendSellerReturnToAddressRuleInput!) {
  appendSellerReturnToAddressRule(input: $input) {
    __typename
    ${BUSINESS_ERROR}
    ... on ReturnToAddressRule { ${ADDRESS_RULE} }
    ... on ReturnRuleLimitExceededError { maxAllowed }
    ... on ReturnToAddressValidationError { invalidAddressId }
    ${CONDITION_ERRORS}
  }
}`;

const DELETE_RULE_MUTATION = `
mutation DeleteSellerReturnRule($input: DeleteSellerReturnRuleInput!) {
  deleteSellerReturnRule(input: $input) {
    __typename
    ${BUSINESS_ERROR}
    ... on DeleteSellerReturnRuleSuccess { ruleId name }
  }
}`;

const UPDATE_RESPONSE_RULE_CONDITION_MUTATION = `
mutation UpdateSellerReturnResponseRuleCondition($input: UpdateSellerReturnResponseRuleConditionInput!) {
  updateSellerReturnResponseRuleCondition(input: $input) {
    __typename
    ${BUSINESS_ERROR}
    ... on ReturnResponseRule { ${RESPONSE_RULE} }
    ${CONDITION_ERRORS}
  }
}`;

const UPDATE_RESPONSE_RULES_PRIORITIES_MUTATION = `
mutation UpdateSellerReturnResponseRulesPriorities($input: UpdateSellerReturnResponseRulesPrioritiesInput!) {
  updateSellerReturnResponseRulesPriorities(input: $input) {
    __typename
    ${BUSINESS_ERROR}
    ... on UpdateSellerReturnResponseRulesPrioritiesSuccess { returnResponseRules { ${RESPONSE_RULE} } }
    ${PRIORITY_ERRORS}
  }
}`;

const UPDATE_RULE_STATUS_MUTATION = `
mutation UpdateSellerReturnRuleStatus($input: UpdateSellerReturnRuleStatusInput!) {
  updateSellerReturnRuleStatus(input: $input) {
    __typename
    ${BUSINESS_ERROR}
    ... on ReturnResponseRule { ${RESPONSE_RULE} }
    ... on ReturnToAddressRule { ${ADDRESS_RULE} }
  }
}`;

const UPDATE_RETURN_TO_ADDRESS_RULE_CONDITION_MUTATION = `
mutation UpdateSellerReturnToAddressRuleCondition($input: UpdateSellerReturnToAddressRuleConditionInput!) {
  updateSellerReturnToAddressRuleCondition(input: $input) {
    __typename
    ${BUSINESS_ERROR}
    ... on ReturnToAddressRule { ${ADDRESS_RULE} }
    ${CONDITION_ERRORS}
  }
}`;

const UPDATE_RETURN_TO_ADDRESS_RULES_PRIORITIES_MUTATION = `
mutation UpdateSellerReturnToAddressRulesPriorities($input: UpdateSellerReturnToAddressRulesPrioritiesInput!) {
  updateSellerReturnToAddressRulesPriorities(input: $input) {
    __typename
    ${BUSINESS_ERROR}
    ... on UpdateSellerReturnToAddressRulesPrioritiesSuccess { returnToAddressRules { ${ADDRESS_RULE} } }
    ${PRIORITY_ERRORS}
  }
}`;

const listingMarketplaceField = string()
  .min(1)
  .describe('The marketplace the rules are for, such as EBAY_US.');

const ruleIdField = string()
  .min(1)
  .describe(
    'The rule ID, from sellerReturnPreference in ebay_run_graphql_query.',
  );

const newNameField = string()
  .min(1)
  .describe(
    "A name no other rule has: letters, numbers, hyphen, underscore, period, colon, comma or apostrophe, among eBay's allowed characters.",
  );

const conditionSetField = looseObject({}).describe(
  'When the rule applies: eBay ReturnRuleConditionSetInput. operator is AND. Each entry of ruleConditions holds one of categoryCondition, itemLocationCountriesCondition, listingGroupCondition, refundRangeCondition, returnReasonCondition or returnShipmentOriginCountriesCondition. Example: {"operator": "AND", "ruleConditions": [{"returnReasonCondition": {"returnReasons": ["DEFECTIVE"]}}, {"refundRangeCondition": {"maxAmountInListingCurrency": "20.00"}}]}.',
);

const addressRouteField = object({
  returnToAddressRoutingStrategy: choice([
    'RETURN_TO_ADDRESS_CLOSEST_TO_BUYER',
    'RETURN_TO_ORIGINAL_SHIP_FROM_ADDRESS',
    'RETURN_TO_SPECIFIC_ADDRESS',
  ]).describe('How eBay picks the address the item goes back to.'),
  addressId: string()
    .min(1)
    .optional()
    .describe('The address, for RETURN_TO_SPECIFIC_ADDRESS.'),
}).describe('Where returns that match the rule are sent.');

const prioritizedRuleIdsField = array(string().min(1))
  .min(1)
  .describe(
    'Every rule ID of this kind, disabled ones too, with the one to check first at the start.',
  );

export function registerSellReturnRulesTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/develop/api/sell/return_rules#sell-return_rules-mutation-appendsellerreturnresponserule */
  server.registerTool(
    'ebay_append_seller_return_response_rule',
    {
      description:
        'Adds a rule that answers matching future returns by itself, last in priority. It can give refunds automatically, even letting the buyer keep the item, so ask the seller first. Needs the sell.return.preference scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        listingMarketplace: listingMarketplaceField,
        name: newNameField,
        conditionSet: conditionSetField,
        responseStrategy: choice([
          'APPROVE_KEEP_THE_ITEM',
          'APPROVE_RETURN_THE_ITEM',
        ]).describe(
          'APPROVE_KEEP_THE_ITEM refunds without getting the item back. APPROVE_RETURN_THE_ITEM approves the return.',
        ),
      }),
    },
    async function appendSellerReturnResponseRule(returnRule) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'appendSellerReturnResponseRule',
        query: APPEND_RESPONSE_RULE_MUTATION,
        input: returnRule,
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/return_rules#sell-return_rules-mutation-appendsellerreturntoaddressrule */
  server.registerTool(
    'ebay_append_seller_return_to_address_rule',
    {
      description:
        'Adds a rule that picks the return address of matching future returns by itself, last in priority. Ask the seller first. Needs the sell.return.preference scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        listingMarketplace: listingMarketplaceField,
        name: newNameField,
        conditionSet: conditionSetField,
        addressRoute: addressRouteField,
      }),
    },
    async function appendSellerReturnToAddressRule(returnRule) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'appendSellerReturnToAddressRule',
        query: APPEND_RETURN_TO_ADDRESS_RULE_MUTATION,
        input: returnRule,
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/return_rules#sell-return_rules-mutation-deletesellerreturnrule */
  server.registerTool(
    'ebay_delete_seller_return_rule',
    {
      description:
        'Deletes a return rule, so future returns are no longer handled by it. It cannot be undone, so ask the seller first. Needs the sell.return.preference scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({ ruleId: ruleIdField }),
    },
    async function deleteSellerReturnRule({ ruleId }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'deleteSellerReturnRule',
        query: DELETE_RULE_MUTATION,
        input: { ruleId },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/return_rules#sell-return_rules-mutation-updatesellerreturnresponserulecondition */
  server.registerTool(
    'ebay_update_seller_return_response_rule_condition',
    {
      description:
        'Replaces all conditions of a return response rule, which changes which future returns it answers or refunds by itself. Ask the seller first. Needs the sell.return.preference scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        ruleId: ruleIdField,
        conditionSet: conditionSetField,
        name: newNameField.optional(),
      }),
    },
    async function updateSellerReturnResponseRuleCondition(ruleChange) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'updateSellerReturnResponseRuleCondition',
        query: UPDATE_RESPONSE_RULE_CONDITION_MUTATION,
        input: ruleChange,
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/return_rules#sell-return_rules-mutation-updatesellerreturnresponserulespriorities */
  server.registerTool(
    'ebay_update_seller_return_response_rules_priorities',
    {
      description:
        'Reorders the return response rules, which can change which future returns are refunded by themselves. Ask the seller first. Needs the sell.return.preference scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        listingMarketplace: listingMarketplaceField,
        prioritizedRuleIds: prioritizedRuleIdsField,
      }),
    },
    async function updateSellerReturnResponseRulesPriorities(priorities) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'updateSellerReturnResponseRulesPriorities',
        query: UPDATE_RESPONSE_RULES_PRIORITIES_MUTATION,
        input: priorities,
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/return_rules#sell-return_rules-mutation-updatesellerreturnrulestatus */
  server.registerTool(
    'ebay_update_seller_return_rule_status',
    {
      description:
        'Turns a return rule on or off. A rule that is on acts by itself on future returns and may give refunds automatically, so ask the seller first. Needs the sell.return.preference scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        ruleId: ruleIdField,
        status: choice(['ENABLED', 'DISABLED']).describe(
          'ENABLED to turn the rule on.',
        ),
      }),
    },
    async function updateSellerReturnRuleStatus({ ruleId, status }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'updateSellerReturnRuleStatus',
        query: UPDATE_RULE_STATUS_MUTATION,
        input: { ruleId, status },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/return_rules#sell-return_rules-mutation-updatesellerreturntoaddressrulecondition */
  server.registerTool(
    'ebay_update_seller_return_to_address_rule_condition',
    {
      description:
        'Replaces all conditions and the address choice of a return address rule, for future returns. Ask the seller first. Needs the sell.return.preference scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        ruleId: ruleIdField,
        conditionSet: conditionSetField,
        addressRoute: addressRouteField,
        name: newNameField.optional(),
      }),
    },
    async function updateSellerReturnToAddressRuleCondition(ruleChange) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'updateSellerReturnToAddressRuleCondition',
        query: UPDATE_RETURN_TO_ADDRESS_RULE_CONDITION_MUTATION,
        input: ruleChange,
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/return_rules#sell-return_rules-mutation-updatesellerreturntoaddressrulespriorities */
  server.registerTool(
    'ebay_update_seller_return_to_address_rules_priorities',
    {
      description:
        'Reorders the return address rules, which can change where future returns are sent. Ask the seller first. Needs the sell.return.preference scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        listingMarketplace: listingMarketplaceField,
        prioritizedRuleIds: prioritizedRuleIdsField,
      }),
    },
    async function updateSellerReturnToAddressRulesPriorities(priorities) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'updateSellerReturnToAddressRulesPriorities',
        query: UPDATE_RETURN_TO_ADDRESS_RULES_PRIORITIES_MUTATION,
        input: priorities,
      });

      return createToolReply(ebayReply);
    },
  );
}
