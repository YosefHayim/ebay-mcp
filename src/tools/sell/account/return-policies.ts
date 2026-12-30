import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { ACCOUNT_API_PATH } from './api-path.js';

const RETURN_POLICY_DESCRIPTION =
  'eBay ReturnPolicyRequest. If returnsAccepted is true, returnPeriod and returnShippingCostPayer are required. An update replaces the whole policy. Such as {"name": "30 days", "marketplaceId": "EBAY_US", "categoryTypes": [{"name": "ALL_EXCLUDING_MOTORS_VEHICLES"}], "returnsAccepted": true, "returnPeriod": {"value": 30, "unit": "DAY"}, "returnShippingCostPayer": "BUYER"}.';

export function registerReturnPolicyTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/account/resources/return_policy/methods/getReturnPolicies */
  server.registerTool(
    'ebay_account_get_return_policies',
    {
      description:
        "Returns all the seller's return policies for one marketplace.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string()
          .min(1)
          .describe(
            'The marketplace whose policies to return, such as EBAY_US.',
          ),
      }),
    },
    async function getReturnPolicies({ marketplaceId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ACCOUNT_API_PATH}/return_policy`,
        tokenKind: 'user',
        query: { marketplace_id: marketplaceId },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/resources/return_policy/methods/createReturnPolicy */
  server.registerTool(
    'ebay_create_return_policy',
    {
      description:
        'Creates a return business policy for one marketplace on the live account. Not for motor vehicle listings.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        returnPolicyRequest: looseObject({}).describe(
          RETURN_POLICY_DESCRIPTION,
        ),
      }),
    },
    async function createReturnPolicy({ returnPolicyRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${ACCOUNT_API_PATH}/return_policy`,
        tokenKind: 'user',
        document: returnPolicyRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/resources/return_policy/methods/getReturnPolicy */
  server.registerTool(
    'ebay_get_return_policy',
    {
      description: 'Returns one return policy by its ID.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        returnPolicyId: string()
          .min(1)
          .describe(
            'The return policy ID, from ebay_account_get_return_policies.',
          ),
      }),
    },
    async function getReturnPolicy({ returnPolicyId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ACCOUNT_API_PATH}/return_policy/${encodeURIComponent(returnPolicyId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/resources/return_policy/methods/updateReturnPolicy */
  server.registerTool(
    'ebay_update_return_policy',
    {
      description:
        'Replaces a return policy on the live account. Send the complete policy, not only the changes.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        returnPolicyId: string()
          .min(1)
          .describe(
            'ID of the policy to replace, from ebay_account_get_return_policies.',
          ),
        returnPolicyRequest: looseObject({}).describe(
          RETURN_POLICY_DESCRIPTION,
        ),
      }),
    },
    async function updateReturnPolicy({ returnPolicyId, returnPolicyRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'PUT',
        path: `${ACCOUNT_API_PATH}/return_policy/${encodeURIComponent(returnPolicyId)}`,
        tokenKind: 'user',
        document: returnPolicyRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/resources/return_policy/methods/deleteReturnPolicy */
  server.registerTool(
    'ebay_delete_return_policy',
    {
      description: 'Deletes a return policy from the live account.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        returnPolicyId: string()
          .min(1)
          .describe(
            'ID of the policy to delete, from ebay_account_get_return_policies.',
          ),
      }),
    },
    async function deleteReturnPolicy({ returnPolicyId }) {
      const ebayReply = await client.sendRequest({
        method: 'DELETE',
        path: `${ACCOUNT_API_PATH}/return_policy/${encodeURIComponent(returnPolicyId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/resources/return_policy/methods/getReturnPolicyByName */
  server.registerTool(
    'ebay_get_return_policy_by_name',
    {
      description:
        'Returns one return policy, found by its name and marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string()
          .min(1)
          .describe('The marketplace of the policy, such as EBAY_US.'),
        name: string()
          .min(1)
          .describe(
            "The seller's name for the policy, as listed by ebay_account_get_return_policies.",
          ),
      }),
    },
    async function getReturnPolicyByName({ marketplaceId, name }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ACCOUNT_API_PATH}/return_policy/get_by_policy_name`,
        tokenKind: 'user',
        query: { marketplace_id: marketplaceId, name },
      });
      return createToolReply(ebayReply);
    },
  );
}
