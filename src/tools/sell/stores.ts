import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';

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
        "Returns the category tree of the seller's eBay store, up to three levels, with category IDs.",
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function getStoreCategories() {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${STORES_API_PATH}/store/categories`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/stores/resources/store/methods/addStoreCategory */
  server.registerTool(
    'ebay_add_store_category',
    {
      description:
        'Adds a category to the live eBay store. Runs in the background: check ebay_get_store_tasks and wait before the next category change.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        addStoreCategoryRequestType: looseObject({}).describe(
          'eBay AddStoreCategoryRequestType, such as {"categoryName": "Shoes"}.',
        ),
      }),
    },
    async function addStoreCategory({ addStoreCategoryRequestType }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${STORES_API_PATH}/store/categories`,
        tokenKind: 'user',
        document: addStoreCategoryRequestType,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/stores/resources/store/methods/renameStoreCategory */
  server.registerTool(
    'ebay_rename_store_category',
    {
      description:
        'Renames a category in the live eBay store. Runs in the background: check ebay_get_store_tasks and wait before the next category change.',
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
        renameStoreCategoryRequestType: looseObject({}).describe(
          'eBay RenameStoreCategoryRequestType, such as {"categoryName": "Sneakers"}.',
        ),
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
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/stores/resources/store/methods/deleteStoreCategory */
  server.registerTool(
    'ebay_delete_store_category',
    {
      description:
        'Deletes a category from the live eBay store. Runs in the background: check ebay_get_store_tasks and wait before the next category change.',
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
          .describe(
            'eBay DeleteStoreCategoryRequestType. Needed only if the category has active listings, such as {"listingDestinationCategoryId": "1"}.',
          ),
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
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/stores/resources/store/methods/getStore */
  server.registerTool(
    'ebay_get_store',
    {
      description: "Returns the seller's eBay store name, URL and description.",
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function getStore() {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${STORES_API_PATH}/store`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/stores/resources/store/methods/getStoreTask */
  server.registerTool(
    'ebay_get_store_task',
    {
      description: 'Returns the status of one store category change task.',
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
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/stores/resources/store/methods/getStoreTasks */
  server.registerTool(
    'ebay_get_store_tasks',
    {
      description: 'Returns the status of all background store tasks.',
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function getStoreTasks() {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${STORES_API_PATH}/store/tasks`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/stores/resources/store/methods/moveStoreCategory */
  server.registerTool(
    'ebay_move_store_category',
    {
      description:
        'Moves a category in the live eBay store. Runs in the background: check ebay_get_store_tasks and wait before the next category change.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        moveStoreCategoryRequestType: looseObject({}).describe(
          'eBay MoveStoreCategoryRequestType. destinationParentCategoryId "-999" means top level. Such as {"categoryId": "123", "destinationParentCategoryId": "-999"}.',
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
      return createToolReply(ebayReply);
    },
  );
}
