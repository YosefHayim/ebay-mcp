import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';

import type { EbayClient } from '../ebay/ebay-client.js';

const STORES_API_PATH = '/sell/stores/v1';

export function registerSellStoresTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/stores/resources/store/methods/getStoreCategories */
  server.registerTool(
    'ebay_get_store_categories',
    {
      description:
        "This method is used to retrieve the category hierarchy for an eBay user's store.",
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function getStoreCategories() {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${STORES_API_PATH}/store/categories`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/stores/resources/store/methods/addStoreCategory */
  server.registerTool(
    'ebay_add_store_category',
    {
      description:
        "This method is used to add a single new custom category to a user's eBay store through an asynchronous request.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        addStoreCategoryRequestType: looseObject({})
          .optional()
          .describe('eBay AddStoreCategoryRequestType.'),
      }),
    },
    async function addStoreCategory({ addStoreCategoryRequestType }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${STORES_API_PATH}/store/categories`,
        tokenKind: 'user',
        document: addStoreCategoryRequestType,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/stores/resources/store/methods/renameStoreCategory */
  server.registerTool(
    'ebay_rename_store_category',
    {
      description:
        "This method is used to rename the single category of a user's eBay store through an asynchronous request.",
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        categoryId: string()
          .min(1)
          .describe(
            'eBay auto-generates this identifier when a seller establishes a custom store category.',
          ),
        renameStoreCategoryRequestType: looseObject({})
          .optional()
          .describe('eBay RenameStoreCategoryRequestType.'),
      }),
    },
    async function renameStoreCategory({
      categoryId,
      renameStoreCategoryRequestType,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'PUT',
        path: `${STORES_API_PATH}/store/categories/${encodeURIComponent(categoryId)}`,
        tokenKind: 'user',
        document: renameStoreCategoryRequestType,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/stores/resources/store/methods/deleteStoreCategory */
  server.registerTool(
    'ebay_delete_store_category',
    {
      description:
        "This method is used to delete one custom category of a user's eBay store through an asynchronous request.",
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        categoryId: string()
          .min(1)
          .describe(
            'eBay auto-generates this identifier when a seller establishes a custom store category.',
          ),
        deleteStoreCategoryRequestType: looseObject({})
          .optional()
          .describe('eBay DeleteStoreCategoryRequestType.'),
      }),
    },
    async function deleteStoreCategory({
      categoryId,
      deleteStoreCategoryRequestType,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'DELETE',
        path: `${STORES_API_PATH}/store/categories/${encodeURIComponent(categoryId)}`,
        tokenKind: 'user',
        document: deleteStoreCategoryRequestType,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/stores/resources/store/methods/getStore */
  server.registerTool(
    'ebay_get_store',
    {
      description:
        "This method is used to retrieve information for an eBay user's store such as store name, store URL, and description.",
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function getStore() {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${STORES_API_PATH}/store`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/stores/resources/store/methods/getStoreTask */
  server.registerTool(
    'ebay_get_store_task',
    {
      description:
        'This method retrieves the current status of a recent store operation.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        taskId: string()
          .min(1)
          .describe(
            'The unique identifier of an eBay Store async task. A taskId value is returned in the response of other successful calls.',
          ),
      }),
    },
    async function getStoreTask({ taskId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${STORES_API_PATH}/store/tasks/${encodeURIComponent(taskId)}`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/stores/resources/store/methods/getStoreTasks */
  server.registerTool(
    'ebay_get_store_tasks',
    {
      description:
        'This method retrieves the status of all async store tasks for a store.',
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function getStoreTasks() {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${STORES_API_PATH}/store/tasks`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/stores/resources/store/methods/moveStoreCategory */
  server.registerTool(
    'ebay_move_store_category',
    {
      description:
        "This method is used to move an existing user's eBay store custom category through an asynchronous request.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        moveStoreCategoryRequestType: looseObject({}).describe(
          'eBay MoveStoreCategoryRequestType.',
        ),
      }),
    },
    async function moveStoreCategory({ moveStoreCategoryRequestType }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${STORES_API_PATH}/store/categories/move_category`,
        tokenKind: 'user',
        document: moveStoreCategoryRequestType,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}
