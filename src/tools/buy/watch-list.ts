import type { McpServer } from '@modelcontextprotocol/server';
import { array, object, string } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';

const BUSINESS_ERROR = '... on BusinessError { errorCode errorMessage }';

const WATCH_LIST_SIZE = 'watchListCount watchListMaximum';

const ADDED_ITEMS = 'addedItems { itemId }';

const REMOVED_ITEMS = 'numberOfItemsUnwatched removedItems { itemId }';

const REFUSED_ITEMS = 'failedItems { item { itemId } reason }';

const ADD_TO_WATCH_LIST_MUTATION = `
mutation AddToWatchList($input: AddToWatchListInput!) {
  addToWatchList(input: $input) {
    __typename
    ${BUSINESS_ERROR}
    ... on AddToWatchListSuccess { ${ADDED_ITEMS} ${WATCH_LIST_SIZE} }
    ... on AddToWatchListPartialFailure { ${ADDED_ITEMS} ${REFUSED_ITEMS} ${WATCH_LIST_SIZE} }
    ... on AddToWatchListFailure { ${REFUSED_ITEMS} ${WATCH_LIST_SIZE} }
  }
}`;

const REMOVE_FROM_WATCH_LIST_MUTATION = `
mutation RemoveFromWatchList($input: RemoveFromWatchListInput!) {
  removeFromWatchList(input: $input) {
    __typename
    ${BUSINESS_ERROR}
    ... on RemoveFromWatchListSuccess { ${REMOVED_ITEMS} ${WATCH_LIST_SIZE} }
    ... on RemoveFromWatchListPartialFailure { ${REMOVED_ITEMS} ${REFUSED_ITEMS} ${WATCH_LIST_SIZE} }
    ... on RemoveFromWatchListFailure { ${REFUSED_ITEMS} ${WATCH_LIST_SIZE} }
  }
}`;

const REMOVE_ALL_FROM_WATCH_LIST_MUTATION = `
mutation RemoveAllFromWatchList {
  removeAllFromWatchList {
    __typename
    ... on RemoveAllFromWatchListSuccess { numberOfItemsUnwatched }
  }
}`;

const watchListItemsField = array(
  object({
    itemId: string().min(1).describe("eBay's ID of the item."),
  }),
).min(1);

export function registerBuyWatchListTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/develop/api/buy/watch_list#buy-watch_list-mutation-addtowatchlist */
  server.registerTool(
    'ebay_add_to_watch_list',
    {
      description:
        "Adds items to the user's watch list. eBay may refuse some of them: check failedItems. Needs the buy.watchlist scope.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        itemsToAdd: watchListItemsField.describe('The items to watch.'),
      }),
    },
    async function addToWatchList({ itemsToAdd }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'addToWatchList',
        query: ADD_TO_WATCH_LIST_MUTATION,
        input: { itemsToAdd },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/buy/watch_list#buy-watch_list-mutation-removefromwatchlist */
  server.registerTool(
    'ebay_remove_from_watch_list',
    {
      description:
        "Removes items from the user's watch list. eBay may refuse some of them: check failedItems. Needs the buy.watchlist scope.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        itemsToRemove: watchListItemsField.describe(
          'The items to stop watching.',
        ),
      }),
    },
    async function removeFromWatchList({ itemsToRemove }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'removeFromWatchList',
        query: REMOVE_FROM_WATCH_LIST_MUTATION,
        input: { itemsToRemove },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/buy/watch_list#buy-watch_list-mutation-removeallfromwatchlist */
  server.registerTool(
    'ebay_remove_all_from_watch_list',
    {
      description:
        "Empties the user's whole watch list. It cannot be undone, so ask the user first. Needs the buy.watchlist scope.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({}),
    },
    async function removeAllFromWatchList() {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'removeAllFromWatchList',
        query: REMOVE_ALL_FROM_WATCH_LIST_MUTATION,
        input: {},
      });

      return createToolReply(ebayReply);
    },
  );
}
