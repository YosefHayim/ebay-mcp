import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { ACCOUNT_API_PATH } from './api-path.js';

const PROGRAM_DESCRIPTION =
  'eBay Program, such as {"programType": "SELLING_POLICY_MANAGEMENT"}.';

export function registerPaymentsProgramTools(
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
      return createToolReply(ebayReply);
    },
  );
}

export function registerOnboardingTools(
  server: McpServer,
  client: EbayClient,
): void {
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
      return createToolReply(ebayReply);
    },
  );
}

export function registerPrivilegeTools(
  server: McpServer,
  client: EbayClient,
): void {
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
      return createToolReply(ebayReply);
    },
  );
}

export function registerProgramTools(
  server: McpServer,
  client: EbayClient,
): void {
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
      return createToolReply(ebayReply);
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
        program: looseObject({}).describe(PROGRAM_DESCRIPTION),
      }),
    },
    async function optInToProgram({ program }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${ACCOUNT_API_PATH}/program/opt_in`,
        tokenKind: 'user',
        document: program,
      });
      return createToolReply(ebayReply);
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
        program: looseObject({}).describe(PROGRAM_DESCRIPTION),
      }),
    },
    async function optOutOfProgram({ program }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${ACCOUNT_API_PATH}/program/opt_out`,
        tokenKind: 'user',
        document: program,
      });
      return createToolReply(ebayReply);
    },
  );
}

export function registerSellerSubscriptionTools(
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
      return createToolReply(ebayReply);
    },
  );
}

export function registerKycTools(server: McpServer, client: EbayClient): void {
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
      return createToolReply(ebayReply);
    },
  );
}

export function registerAdvertisingEligibilityTools(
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
      return createToolReply(ebayReply);
    },
  );
}
