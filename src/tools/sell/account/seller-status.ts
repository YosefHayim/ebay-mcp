import type { McpServer } from '@modelcontextprotocol/server';
import { object, string } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { ACCOUNT_API_PATH } from './api-path.js';

export function registerPrivilegeTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/account/resources/privilege/methods/getPrivileges */
  server.registerTool(
    'ebay_get_privileges',
    {
      description:
        "Returns whether the seller's eBay registration is complete, and their selling limit: how much and how many items they may sell.",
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
        'Returns whether the seller is eligible for eBay advertising programs.',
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
