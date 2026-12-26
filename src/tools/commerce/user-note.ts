import type { McpServer } from '@modelcontextprotocol/server';
import { object, string } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { BUSINESS_ERROR } from '../../ebay/graphql-reply.js';
import { createToolReply } from '../tool-reply.js';

const NOTE_ERRORS = `
    ${BUSINESS_ERROR}
    ... on ReferenceArgumentsNotFound { argumentNames }`;

const SAVE_USER_NOTE_MUTATION = `
mutation CreateOrReplaceUserNote($input: CreateOrReplaceUserNoteInput!) {
  createOrReplaceUserNote(input: $input) {
    __typename
    ... on CreateOrReplaceUserNoteSuccess { userNote { note } }
    ${NOTE_ERRORS}
  }
}`;

const DELETE_USER_NOTE_MUTATION = `
mutation DeleteUserNote($input: DeleteUserNoteInput!) {
  deleteUserNote(input: $input) {
    __typename
    ${NOTE_ERRORS}
  }
}`;

const noteTargetFields = {
  itemId: string().min(1).describe('The ID of the item the note is about.'),
  orderLineItemId: string()
    .optional()
    .describe('The sold item in an order, when the note is about that sale.'),
};

export function registerCommerceUserNoteTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/develop/api/commerce/user/commerce_user_note */
  server.registerTool(
    'ebay_create_or_replace_user_note',
    {
      description:
        "Saves the user's private note on an item or a sale, and replaces the note that was there. Only the user sees it. Needs the commerce.usernote scope.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        ...noteTargetFields,
        userNote: string()
          .min(1)
          .max(255)
          .describe('The text of the note, up to 255 characters.'),
      }),
    },
    async function createOrReplaceUserNote({
      itemId,
      orderLineItemId,
      userNote,
    }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'createOrReplaceUserNote',
        query: SAVE_USER_NOTE_MUTATION,
        input: { itemId, orderLineItemId, userNote },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/commerce/user/commerce_user_note */
  server.registerTool(
    'ebay_delete_user_note',
    {
      description:
        "Deletes the user's private note on an item or a sale. Needs the commerce.usernote scope.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object(noteTargetFields),
    },
    async function deleteUserNote({ itemId, orderLineItemId }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'deleteUserNote',
        query: DELETE_USER_NOTE_MUTATION,
        input: { itemId, orderLineItemId },
      });

      return createToolReply(ebayReply);
    },
  );
}
