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
        'This method retrieves all the return policies configured for the marketplace you specify using the marketplace_id query parameter.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string()
          .min(1)
          .describe(
            'This query parameter specifies the ID of the eBay marketplace of the policies you want to retrieve.',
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
        "This method creates a new return policy where the policy encapsulates seller's terms for returning items.",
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
      description:
        'This method retrieves the complete details of the return policy specified by the returnPolicyId path parameter.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        returnPolicyId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the return policy you want to retrieve.',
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
        'This method updates an existing return policy. Specify the policy you want to update using the return_policy_id path parameter.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        returnPolicyId: string()
          .min(1)
          .describe(
            'This path parameter specifies the ID of the return policy you want to update.',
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
      description:
        'This method deletes a return policy. Supply the ID of the policy you want to delete in the returnPolicyId path parameter.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        returnPolicyId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the return policy you want to delete.',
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
        'This method retrieves the details of a specific return policy.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string()
          .min(1)
          .describe(
            'This query parameter specifies the ID of the eBay marketplace of the policy you want to retrieve.',
          ),
        name: string()
          .min(1)
          .describe(
            'This query parameter specifies the seller-defined name of the return policy you want to retrieve.',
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
