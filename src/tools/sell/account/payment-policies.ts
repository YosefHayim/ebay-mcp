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
      description:
        'This method retrieves all the payment business policies configured for the marketplace you specify using the marketplace_id query parameter.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string()
          .min(1)
          .describe(
            'This query parameter specifies the eBay marketplace of the policies you want to retrieve.',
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
      description:
        "This method creates a new payment policy where the policy encapsulates seller's terms for order payments.",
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
      description:
        'This method retrieves the complete details of a payment policy.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        paymentPolicyId: string()
          .min(1)
          .describe(
            'This path parameter specifies the ID of the payment policy you want to retrieve.',
          ),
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
        'This method updates an existing payment policy. Specify the policy you want to update using the payment_policy_id path parameter.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        paymentPolicyId: string()
          .min(1)
          .describe(
            'This path parameter specifies the ID of the payment policy you want to update.',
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
      description:
        'This method deletes a payment policy. Supply the ID of the policy you want to delete in the paymentPolicyId path parameter.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        paymentPolicyId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique identifier of the payment policy you want to delete.',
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
        'This method retrieves the details of a specific payment policy.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string()
          .min(1)
          .describe(
            'This query parameter specifies the eBay marketplace of the policy you want to retrieve.',
          ),
        name: string()
          .min(1)
          .describe(
            'This query parameter specifies the seller-defined name of the payment policy you want to retrieve.',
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
