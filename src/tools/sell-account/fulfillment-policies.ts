import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';
import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';
import { ACCOUNT_API_PATH } from './request-parts.js';

export function registerFulfillmentPolicyTools(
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
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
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
      return createToolReply(ebayReply);
    },
  );
}

export function registerRateTableTools(
  server: McpServer,
  client: EbayClient,
): void {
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
      return createToolReply(ebayReply);
    },
  );
}
