import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { ACCOUNT_API_PATH } from './api-path.js';

const PAYMENT_POLICY_DESCRIPTION =
  'eBay PaymentPolicyRequest. An update replaces the whole policy. Such as {"name": "Pay now", "marketplaceId": "EBAY_US", "categoryTypes": [{"name": "ALL_EXCLUDING_MOTORS_VEHICLES"}], "immediatePay": true}.';

export function registerPaymentPolicyTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/account/resources/payment_policy/methods/getPaymentPolicies */
  server.registerTool(
    'ebay_get_payment_policies',
    {
      description: 'Returns all payment policies for one marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string()
          .min(1)
          .describe(
            'The marketplace whose policies to return, such as EBAY_US.',
          ),
      }),
    },
    async function getPaymentPolicies({ marketplaceId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ACCOUNT_API_PATH}/payment_policy`,
        tokenKind: 'user',
        query: { marketplace_id: marketplaceId },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/resources/payment_policy/methods/createPaymentPolicy */
  server.registerTool(
    'ebay_create_payment_policy',
    {
      description: 'Creates a payment business policy on the live account.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        paymentPolicyRequest: looseObject({}).describe(
          PAYMENT_POLICY_DESCRIPTION,
        ),
      }),
    },
    async function createPaymentPolicy({ paymentPolicyRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${ACCOUNT_API_PATH}/payment_policy`,
        tokenKind: 'user',
        document: paymentPolicyRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/resources/payment_policy/methods/getPaymentPolicy */
  server.registerTool(
    'ebay_get_payment_policy',
    {
      description: 'Returns one payment policy by its ID.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        paymentPolicyId: string()
          .min(1)
          .describe('The payment policy ID, from ebay_get_payment_policies.'),
      }),
    },
    async function getPaymentPolicy({ paymentPolicyId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ACCOUNT_API_PATH}/payment_policy/${encodeURIComponent(paymentPolicyId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/resources/payment_policy/methods/updatePaymentPolicy */
  server.registerTool(
    'ebay_update_payment_policy',
    {
      description:
        'Replaces a payment policy on the live account. Send the complete policy, not only the changes.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        paymentPolicyId: string()
          .min(1)
          .describe(
            'ID of the policy to replace, from ebay_get_payment_policies.',
          ),
        paymentPolicyRequest: looseObject({}).describe(
          PAYMENT_POLICY_DESCRIPTION,
        ),
      }),
    },
    async function updatePaymentPolicy({
      paymentPolicyId,
      paymentPolicyRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'PUT',
        path: `${ACCOUNT_API_PATH}/payment_policy/${encodeURIComponent(paymentPolicyId)}`,
        tokenKind: 'user',
        document: paymentPolicyRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/resources/payment_policy/methods/deletePaymentPolicy */
  server.registerTool(
    'ebay_delete_payment_policy',
    {
      description: 'Deletes a payment policy from the live account.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        paymentPolicyId: string()
          .min(1)
          .describe(
            'ID of the policy to delete, from ebay_get_payment_policies.',
          ),
      }),
    },
    async function deletePaymentPolicy({ paymentPolicyId }) {
      const ebayReply = await client.sendRequest({
        method: 'DELETE',
        path: `${ACCOUNT_API_PATH}/payment_policy/${encodeURIComponent(paymentPolicyId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/resources/payment_policy/methods/getPaymentPolicyByName */
  server.registerTool(
    'ebay_get_payment_policy_by_name',
    {
      description:
        'Returns one payment policy, found by its name and marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string()
          .min(1)
          .describe('The marketplace of the policy, such as EBAY_US.'),
        name: string()
          .min(1)
          .describe(
            "The seller's name for the policy, as listed by ebay_get_payment_policies.",
          ),
      }),
    },
    async function getPaymentPolicyByName({ marketplaceId, name }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ACCOUNT_API_PATH}/payment_policy/get_by_policy_name`,
        tokenKind: 'user',
        query: { marketplace_id: marketplaceId, name },
      });
      return createToolReply(ebayReply);
    },
  );
}
