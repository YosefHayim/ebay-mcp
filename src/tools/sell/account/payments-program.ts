import type { McpServer } from '@modelcontextprotocol/server';
import { object, string } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { ACCOUNT_API_PATH } from './api-path.js';

export function registerPaymentsProgramTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/account/resources/payments_program/methods/getPaymentsProgram */
  server.registerTool(
    'ebay_get_payments_program',
    {
      description:
        'Returns whether the seller is opted in to a payments program. Obsolete: eBay says all sellers are already enrolled.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string()
          .min(1)
          .describe('The marketplace to check, such as EBAY_US.'),
        paymentsProgramType: string()
          .min(1)
          .describe(
            'The payments program to check. Only EBAY_PAYMENTS is supported.',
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
        "Returns the seller's onboarding steps for a payments program. Obsolete: eBay says all sellers are already enrolled.",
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
