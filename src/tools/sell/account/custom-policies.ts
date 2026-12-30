import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { ACCOUNT_API_PATH } from './api-path.js';

export function registerCustomPolicyTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/account/resources/custom_policy/methods/getCustomPolicies */
  server.registerTool(
    'ebay_get_custom_policies',
    {
      description:
        "Returns the seller's custom policies for product compliance and takeback rules.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        policyTypes: string()
          .optional()
          .describe(
            'PRODUCT_COMPLIANCE, TAKE_BACK or both, joined with a comma. Leave out to get all types.',
          ),
      }),
    },
    async function getCustomPolicies({ policyTypes }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ACCOUNT_API_PATH}/custom_policy/`,
        tokenKind: 'user',
        query: { policy_types: policyTypes },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/resources/custom_policy/methods/createCustomPolicy */
  server.registerTool(
    'ebay_create_custom_policy',
    {
      description:
        'Creates a product compliance or takeback policy on the live account. Limit per seller: 60 product compliance and 18 takeback policies.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        customPolicyCreateRequest: looseObject({}).describe(
          'eBay CustomPolicyCreateRequest, such as {"name": "Takeback", "label": "Takeback terms", "description": "We take back old devices.", "policyType": "TAKE_BACK"}.',
        ),
      }),
    },
    async function createCustomPolicy({ customPolicyCreateRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${ACCOUNT_API_PATH}/custom_policy/`,
        tokenKind: 'user',
        document: customPolicyCreateRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/resources/custom_policy/methods/getCustomPolicy */
  server.registerTool(
    'ebay_get_custom_policy',
    {
      description:
        'Returns one product compliance or takeback policy by its ID.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        customPolicyId: string()
          .min(1)
          .describe('The custom policy ID, from ebay_get_custom_policies.'),
      }),
    },
    async function getCustomPolicy({ customPolicyId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ACCOUNT_API_PATH}/custom_policy/${encodeURIComponent(customPolicyId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/resources/custom_policy/methods/updateCustomPolicy */
  server.registerTool(
    'ebay_update_custom_policy',
    {
      description:
        'Updates a custom policy on the live account. Overwrites its name, label and description, so send all three.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        customPolicyId: string()
          .min(1)
          .describe('The custom policy ID, from ebay_get_custom_policies.'),
        customPolicyRequest: looseObject({}).describe(
          'eBay CustomPolicyRequest. This overwrites name, label and description, so send all three. Such as {"name": "Takeback", "label": "Takeback terms", "description": "We take back old devices."}.',
        ),
      }),
    },
    async function updateCustomPolicy({ customPolicyId, customPolicyRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'PUT',
        path: `${ACCOUNT_API_PATH}/custom_policy/${encodeURIComponent(customPolicyId)}`,
        tokenKind: 'user',
        document: customPolicyRequest,
      });
      return createToolReply(ebayReply);
    },
  );
}
