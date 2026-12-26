import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';

import type { EbayClient } from '../ebay/ebay-client.js';

const ACCOUNT_API_PATH = '/sell/account/v1';

function registerCustomPolicyTools(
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
          'eBay CustomPolicyCreateRequest.',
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
          'eBay CustomPolicyRequest.',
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerFulfillmentPolicyTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/account/resources/fulfillment_policy/methods/createFulfillmentPolicy */
  server.registerTool(
    'ebay_create_fulfillment_policy',
    {
      description:
        "This method creates a new fulfillment policy for an eBay marketplace where the policy encapsulates seller's terms for fulfilling item purchases.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        fulfillmentPolicyRequest: looseObject({}).describe(
          'eBay FulfillmentPolicyRequest.',
        ),
      }),
    },
    async function createFulfillmentPolicy({ fulfillmentPolicyRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${ACCOUNT_API_PATH}/fulfillment_policy/`,
        tokenKind: 'user',
        document: fulfillmentPolicyRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/resources/fulfillment_policy/methods/getFulfillmentPolicy */
  server.registerTool(
    'ebay_get_fulfillment_policy',
    {
      description:
        'This method retrieves the complete details of a fulfillment policy.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        fulfillmentPolicyId: string()
          .min(1)
          .describe(
            'This path parameter specifies the ID of the fulfillment policy you want to retrieve.',
          ),
      }),
    },
    async function getFulfillmentPolicy({ fulfillmentPolicyId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ACCOUNT_API_PATH}/fulfillment_policy/${encodeURIComponent(fulfillmentPolicyId)}`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/resources/fulfillment_policy/methods/updateFulfillmentPolicy */
  server.registerTool(
    'ebay_update_fulfillment_policy',
    {
      description:
        'This method updates an existing fulfillment policy. Specify the policy you want to update using the fulfillment_policy_id path parameter.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        fulfillmentPolicyId: string()
          .min(1)
          .describe(
            'This path parameter specifies the ID of the fulfillment policy you want to update.',
          ),
        fulfillmentPolicyRequest: looseObject({}).describe(
          'eBay FulfillmentPolicyRequest.',
        ),
      }),
    },
    async function updateFulfillmentPolicy({
      fulfillmentPolicyId,
      fulfillmentPolicyRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'PUT',
        path: `${ACCOUNT_API_PATH}/fulfillment_policy/${encodeURIComponent(fulfillmentPolicyId)}`,
        tokenKind: 'user',
        document: fulfillmentPolicyRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/resources/fulfillment_policy/methods/deleteFulfillmentPolicy */
  server.registerTool(
    'ebay_delete_fulfillment_policy',
    {
      description:
        'This method deletes a fulfillment policy. Supply the ID of the policy you want to delete in the fulfillmentPolicyId path parameter.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        fulfillmentPolicyId: string()
          .min(1)
          .describe(
            'This path parameter specifies the ID of the fulfillment policy to delete.',
          ),
      }),
    },
    async function deleteFulfillmentPolicy({ fulfillmentPolicyId }) {
      const ebayReply = await client.sendRequest({
        method: 'DELETE',
        path: `${ACCOUNT_API_PATH}/fulfillment_policy/${encodeURIComponent(fulfillmentPolicyId)}`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/resources/fulfillment_policy/methods/getFulfillmentPolicies */
  server.registerTool(
    'ebay_get_fulfillment_policies',
    {
      description:
        'This method retrieves all the fulfillment policies configured for the marketplace you specify using the marketplace_id query parameter.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string().describe(
          'This query parameter specifies the eBay marketplace of the policies you want to retrieve.',
        ),
      }),
    },
    async function getFulfillmentPolicies({ marketplaceId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ACCOUNT_API_PATH}/fulfillment_policy`,
        tokenKind: 'user',
        query: { marketplace_id: marketplaceId },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/resources/fulfillment_policy/methods/getFulfillmentPolicyByName */
  server.registerTool(
    'ebay_get_fulfillment_policy_by_name',
    {
      description:
        'This method retrieves the details for a specific fulfillment policy.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string().describe(
          'This query parameter specifies the eBay marketplace of the policy you want to retrieve.',
        ),
        name: string().describe(
          'This query parameter specifies the seller-defined name of the fulfillment policy you want to retrieve.',
        ),
      }),
    },
    async function getFulfillmentPolicyByName({ marketplaceId, name }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ACCOUNT_API_PATH}/fulfillment_policy/get_by_policy_name`,
        tokenKind: 'user',
        query: { marketplace_id: marketplaceId, name },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerPaymentPolicyTools(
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
        marketplaceId: string().describe(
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
          'eBay PaymentPolicyRequest.',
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
          'eBay PaymentPolicyRequest.',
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
        marketplaceId: string().describe(
          'This query parameter specifies the eBay marketplace of the policy you want to retrieve.',
        ),
        name: string().describe(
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerPaymentsProgramTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/account/resources/payments_program/methods/getPaymentsProgram */
  server.registerTool(
    'ebay_get_payments_program',
    {
      description:
        'This method returns whether or not the user is opted-in to the specified payments program.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string()
          .min(1)
          .describe(
            "This path parameter specifies the eBay marketplace of the payments program for which you want to retrieve the seller's status.",
          ),
        paymentsProgramType: string()
          .min(1)
          .describe(
            'This path parameter specifies the payments program whose status is returned by the call.',
          ),
      }),
    },
    async function getPaymentsProgram({ marketplaceId, paymentsProgramType }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ACCOUNT_API_PATH}/payments_program/${encodeURIComponent(marketplaceId)}/${encodeURIComponent(paymentsProgramType)}`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerOnboardingTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/sell/account/static/overview.html */
  server.registerTool(
    'ebay_get_payments_program_onboarding',
    {
      description:
        "This method retrieves a seller's onboarding status for a payments program for a specified marketplace.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string()
          .min(1)
          .describe(
            'The eBay marketplace ID associated with the onboarding status to retrieve.',
          ),
        paymentsProgramType: string()
          .min(1)
          .describe(
            'The type of payments program whose status is returned by the method.',
          ),
      }),
    },
    async function getPaymentsProgramOnboarding({
      marketplaceId,
      paymentsProgramType,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ACCOUNT_API_PATH}/payments_program/${encodeURIComponent(marketplaceId)}/${encodeURIComponent(paymentsProgramType)}/onboarding`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerPrivilegeTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/sell/account/resources/privilege/methods/getPrivileges */
  server.registerTool(
    'ebay_get_privileges',
    {
      description:
        "This method retrieves the seller's current set of privileges, including whether or not the seller's eBay registration has been completed, as well as the details of their site-wide sellingLimit (the amount and quantity…",
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function getPrivileges() {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ACCOUNT_API_PATH}/privilege`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerProgramTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/sell/account/resources/program/methods/getOptedInPrograms */
  server.registerTool(
    'ebay_get_opted_in_programs',
    {
      description:
        'This method gets a list of the seller programs that the seller has opted-in to.',
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function getOptedInPrograms() {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ACCOUNT_API_PATH}/program/get_opted_in_programs`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/resources/program/methods/optInToProgram */
  server.registerTool(
    'ebay_opt_in_to_program',
    {
      description:
        'This method opts the seller in to an eBay seller program. Refer to the Account API overview for information about available eBay seller programs.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        program: looseObject({}).describe('eBay Program.'),
      }),
    },
    async function optInToProgram({ program }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${ACCOUNT_API_PATH}/program/opt_in`,
        tokenKind: 'user',
        document: program,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/resources/program/methods/optOutOfProgram */
  server.registerTool(
    'ebay_opt_out_of_program',
    {
      description:
        'This method opts the seller out of a seller program in which they are currently opted in to.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        program: looseObject({}).describe('eBay Program.'),
      }),
    },
    async function optOutOfProgram({ program }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${ACCOUNT_API_PATH}/program/opt_out`,
        tokenKind: 'user',
        document: program,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerRateTableTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/sell/account/resources/rate_table/methods/getRateTables */
  server.registerTool(
    'ebay_get_rate_tables',
    {
      description:
        "This method retrieves a seller's shipping rate tables for the country specified in the country_code query parameter.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        countryCode: string()
          .optional()
          .describe(
            'This query parameter specifies the two-letter ISO 3166 code of country for which you want shipping rate table information.',
          ),
      }),
    },
    async function getRateTables({ countryCode }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ACCOUNT_API_PATH}/rate_table`,
        tokenKind: 'user',
        query: { country_code: countryCode },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerReturnPolicyTools(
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
        marketplaceId: string().describe(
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
          'eBay ReturnPolicyRequest.',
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
          'eBay ReturnPolicyRequest.',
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
        marketplaceId: string().describe(
          'This query parameter specifies the ID of the eBay marketplace of the policy you want to retrieve.',
        ),
        name: string().describe(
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerSalesTaxTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/sell/account/resources/sales_tax/methods/bulkCreateOrReplaceSalesTax */
  server.registerTool(
    'ebay_bulk_create_or_replace_sales_tax',
    {
      description:
        'This method creates or updates multiple sales-tax table entries.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        bulkSalesTaxInput: looseObject({}).describe('eBay BulkSalesTaxInput.'),
      }),
    },
    async function bulkCreateOrReplaceSalesTax({ bulkSalesTaxInput }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${ACCOUNT_API_PATH}/bulk_create_or_replace_sales_tax`,
        tokenKind: 'user',
        document: bulkSalesTaxInput,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/resources/sales_tax/methods/getSalesTax */
  server.registerTool(
    'ebay_get_sales_tax',
    {
      description:
        'This call retrieves the current sales-tax table entry for a specific tax jurisdiction.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        countryCode: string()
          .min(1)
          .describe(
            'This path parameter specifies the two-letter ISO 3166 code for the country whose sales tax table you want to retrieve.',
          ),
        jurisdictionId: string()
          .min(1)
          .describe(
            'This path parameter specifies the ID of the sales tax jurisdiction for the tax table entry to be retrieved.',
          ),
      }),
    },
    async function getSalesTax({ countryCode, jurisdictionId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ACCOUNT_API_PATH}/sales_tax/${encodeURIComponent(countryCode)}/${encodeURIComponent(jurisdictionId)}`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/resources/sales_tax/methods/createOrReplaceSalesTax */
  server.registerTool(
    'ebay_create_or_replace_sales_tax',
    {
      description:
        'This method creates or updates a sales-tax table entry for a jurisdiction.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        countryCode: string()
          .min(1)
          .describe(
            'This path parameter specifies the two-letter ISO 3166 code for the country for which you want to create a sales tax table entry.',
          ),
        jurisdictionId: string()
          .min(1)
          .describe(
            'This path parameter specifies the ID of the tax jurisdiction for the table entry to be created.',
          ),
        salesTaxBase: looseObject({}).describe('eBay SalesTaxBase.'),
      }),
    },
    async function createOrReplaceSalesTax({
      countryCode,
      jurisdictionId,
      salesTaxBase,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'PUT',
        path: `${ACCOUNT_API_PATH}/sales_tax/${encodeURIComponent(countryCode)}/${encodeURIComponent(jurisdictionId)}`,
        tokenKind: 'user',
        document: salesTaxBase,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/resources/sales_tax/methods/deleteSalesTax */
  server.registerTool(
    'ebay_delete_sales_tax',
    {
      description:
        'This call deletes a sales-tax table entry for a jurisdiction.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        countryCode: string()
          .min(1)
          .describe(
            'This path parameter specifies the two-letter ISO 3166 code for the country whose sales tax table entry you want to delete.',
          ),
        jurisdictionId: string()
          .min(1)
          .describe(
            'This path parameter specifies the ID of the sales tax jurisdiction whose table entry you want to delete.',
          ),
      }),
    },
    async function deleteSalesTax({ countryCode, jurisdictionId }) {
      const ebayReply = await client.sendRequest({
        method: 'DELETE',
        path: `${ACCOUNT_API_PATH}/sales_tax/${encodeURIComponent(countryCode)}/${encodeURIComponent(jurisdictionId)}`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/resources/sales_tax/methods/getSalesTaxes */
  server.registerTool(
    'ebay_get_sales_taxes',
    {
      description:
        'Use this call to retrieve all sales tax table entries that the seller has defined for a specific country.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        countryCode: string().describe(
          'This path parameter specifies the two-letter ISO 3166 code for the country whose tax table you want to retrieve.',
        ),
      }),
    },
    async function getSalesTaxes({ countryCode }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ACCOUNT_API_PATH}/sales_tax`,
        tokenKind: 'user',
        query: { country_code: countryCode },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerSubscriptionTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/account/resources/subscription/methods/getSubscription */
  server.registerTool(
    'ebay_account_get_subscription',
    {
      description:
        'This method retrieves a list of subscriptions associated with the seller account.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        limit: string().optional().describe('This field is for future use.'),
        continuationToken: string()
          .optional()
          .describe('This field is for future use.'),
      }),
    },
    async function getSubscription({ limit, continuationToken }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ACCOUNT_API_PATH}/subscription`,
        tokenKind: 'user',
        query: { limit, continuation_token: continuationToken },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerKycTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/sell/account/resources/kyc/methods/getKYC */
  server.registerTool(
    'ebay_get_kyc',
    {
      description:
        'Returns the identity checks a seller still had to pass to join eBay managed payments. Every seller has joined by now, so eBay should return nothing.',
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function getKYC() {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ACCOUNT_API_PATH}/kyc`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerAdvertisingEligibilityTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/account/resources/advertising_eligibility/methods/getAdvertisingEligibility */
  server.registerTool(
    'ebay_get_advertising_eligibility',
    {
      description:
        'This method allows developers to check the seller eligibility status for eBay advertising programs.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        programTypes: string()
          .optional()
          .describe(
            'A comma-separated list of eBay advertising programs for which eligibility status will be returned.',
          ),
      }),
    },
    async function getAdvertisingEligibility({ programTypes }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ACCOUNT_API_PATH}/advertising_eligibility`,
        tokenKind: 'user',
        query: { program_types: programTypes },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

export function registerSellAccountTools(
  server: McpServer,
  client: EbayClient,
): void {
  registerCustomPolicyTools(server, client);
  registerFulfillmentPolicyTools(server, client);
  registerPaymentPolicyTools(server, client);
  registerPaymentsProgramTools(server, client);
  registerOnboardingTools(server, client);
  registerPrivilegeTools(server, client);
  registerProgramTools(server, client);
  registerRateTableTools(server, client);
  registerReturnPolicyTools(server, client);
  registerSalesTaxTools(server, client);
  registerSubscriptionTools(server, client);
  registerKycTools(server, client);
  registerAdvertisingEligibilityTools(server, client);
}
