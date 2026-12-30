import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { ACCOUNT_API_PATH } from './api-path.js';

const FULFILLMENT_POLICY_DESCRIPTION =
  'eBay FulfillmentPolicyRequest. An update replaces the whole policy. Such as {"name": "Ground", "marketplaceId": "EBAY_US", "categoryTypes": [{"name": "ALL_EXCLUDING_MOTORS_VEHICLES"}], "handlingTime": {"value": 1, "unit": "DAY"}, "shippingOptions": [{"optionType": "DOMESTIC", "costType": "FLAT_RATE", "shippingServices": [{"shippingServiceCode": "USPSPriority", "freeShipping": true}]}]}.';

export function registerFulfillmentPolicyTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/account/resources/fulfillment_policy/methods/createFulfillmentPolicy */
  server.registerTool(
    'ebay_create_fulfillment_policy',
    {
      description:
        'Creates a fulfillment (shipping and handling) business policy for one marketplace on the live account.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        fulfillmentPolicyRequest: looseObject({}).describe(
          FULFILLMENT_POLICY_DESCRIPTION,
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
      description: 'Returns one fulfillment (shipping) policy by its ID.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        fulfillmentPolicyId: string()
          .min(1)
          .describe(
            'The fulfillment policy ID, from ebay_get_fulfillment_policies.',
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
        'Replaces a fulfillment (shipping) policy on the live account. Send the complete policy, not only the changes.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        fulfillmentPolicyId: string()
          .min(1)
          .describe(
            'ID of the policy to replace, from ebay_get_fulfillment_policies.',
          ),
        fulfillmentPolicyRequest: looseObject({}).describe(
          FULFILLMENT_POLICY_DESCRIPTION,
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
        'Deletes a fulfillment (shipping) policy from the live account.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        fulfillmentPolicyId: string()
          .min(1)
          .describe(
            'ID of the policy to delete, from ebay_get_fulfillment_policies.',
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
        'Returns all fulfillment (shipping) policies for one marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string()
          .min(1)
          .describe(
            'The marketplace whose policies to return, such as EBAY_US.',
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
        'Returns one fulfillment (shipping) policy, found by its name and marketplace.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        marketplaceId: string()
          .min(1)
          .describe('The marketplace of the policy, such as EBAY_US.'),
        name: string()
          .min(1)
          .describe(
            "The seller's name for the policy, as listed by ebay_get_fulfillment_policies.",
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
