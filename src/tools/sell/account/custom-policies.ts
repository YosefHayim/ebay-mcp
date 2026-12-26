import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { ACCOUNT_API_PATH } from './request-parts.js';

export function registerCustomPolicyTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/account/resources/custom_policy/methods/getCustomPolicies */
  server.registerTool(
    'ebay_get_custom_policies',
    {
      description:
        "This method retrieves the list of custom policies defined for a seller's account.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        policyTypes: string()
          .optional()
          .describe(
            'This query parameter specifies the type of custom policies to be returned.',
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
        "This method creates a new custom policy that specifies the seller's terms for complying with local governmental regulations.",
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
        'This method retrieves the custom policy specified by the custom_policy_id path parameter.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        customPolicyId: string()
          .min(1)
          .describe(
            'This path parameter is the unique identifier of the custom policy to retrieve.',
          ),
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
        'This method updates an existing custom policy specified by the custom_policy_id path parameter.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        customPolicyId: string()
          .min(1)
          .describe(
            'This path parameter is the unique identifier of the custom policy to update.',
          ),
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
