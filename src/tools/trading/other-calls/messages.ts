import type { McpServer } from '@modelcontextprotocol/server';
import { array, boolean, enum as choice, number, object, string } from 'zod';

import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';

const itemIdField = string().describe('The eBay item ID the message is about.');

const recipientIdField = string().describe(
  'The eBay user ID of the person who gets the message.',
);

const emailCopyToSenderField = boolean()
  .optional()
  .describe('Also email a copy to the sender.');

const messageMediaField = array(
  object({
    MediaURL: string().describe('An image already uploaded to eBay.'),
    MediaName: string().describe('The name shown for the image.'),
  }),
)
  .optional()
  .describe('Images to attach.');

const messageIdsField = array(string())
  .min(1)
  .max(10)
  .describe('Up to 10 message IDs from ebay_get_my_messages.');

const pageNumberField = number()
  .int()
  .min(1)
  .default(1)
  .describe('Page to return, starting at 1.');

const entriesPerPageField = number()
  .int()
  .min(1)
  .max(200)
  .default(25)
  .describe('How many messages one page holds, up to 200.');

export function registerTradingMessageTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/AddMemberMessageAAQToPartner.html */
  server.registerTool(
    'ebay_add_member_message_aaq_to_partner',
    {
      description:
        'Sends a message to the buyer or seller you share an order with. It reaches another person and cannot be undone, so ask the seller first. Prefer ebay_send_message. Uses the Trading call AddMemberMessageAAQToPartner.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        itemId: itemIdField,
        recipientId: recipientIdField,
        questionType: choice([
          'General',
          'Shipping',
          'Payment',
          'MultipleItemShipping',
          'CustomizedSubject',
          'None',
        ]).describe('What the message is about.'),
        subject: string().describe('The subject of the message.'),
        messageBody: string()
          .max(2000)
          .describe('The message as plain text, without HTML.'),
        emailCopyToSender: emailCopyToSenderField,
        messageMedia: messageMediaField,
      }),
    },
    async function addMemberMessageToPartner({
      itemId,
      recipientId,
      questionType,
      subject,
      messageBody,
      emailCopyToSender,
      messageMedia,
    }) {
      const tradingReply = await client.sendTradingCall(
        'AddMemberMessageAAQToPartner',
        {
          ItemID: itemId,
          MemberMessage: {
            QuestionType: questionType,
            RecipientID: recipientId,
            Subject: subject,
            Body: messageBody,
            EmailCopyToSender: emailCopyToSender,
            MessageMedia: messageMedia,
          },
        },
      );
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/AddMemberMessageRTQ.html */
  server.registerTool(
    'ebay_add_member_message_rtq',
    {
      description:
        "Replies to a buyer's question about a listing. It reaches another person and cannot be undone, so ask the seller first. Prefer ebay_send_message. Uses the Trading call AddMemberMessageRTQ.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        itemId: itemIdField.optional(),
        recipientId: recipientIdField,
        parentMessageId: string().describe(
          'The ID of the question being answered.',
        ),
        messageBody: string()
          .max(2000)
          .describe('The reply as plain text, without HTML.'),
        displayToPublic: boolean()
          .optional()
          .describe('Show the question and reply on the listing.'),
        emailCopyToSender: emailCopyToSenderField,
        messageMedia: messageMediaField,
      }),
    },
    async function addMemberMessageReply({
      itemId,
      recipientId,
      parentMessageId,
      messageBody,
      displayToPublic,
      emailCopyToSender,
      messageMedia,
    }) {
      const tradingReply = await client.sendTradingCall('AddMemberMessageRTQ', {
        ItemID: itemId,
        MemberMessage: {
          RecipientID: recipientId,
          ParentMessageID: parentMessageId,
          Body: messageBody,
          DisplayToPublic: displayToPublic,
          EmailCopyToSender: emailCopyToSender,
          MessageMedia: messageMedia,
        },
      });
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/AddMemberMessagesAAQToBidder.html */
  server.registerTool(
    'ebay_add_member_messages_aaq_to_bidder',
    {
      description:
        'Sends up to 10 messages to bidders or Best Offer buyers of active listings. They reach other people and cannot be undone, so ask the seller first. Uses the Trading call AddMemberMessagesAAQToBidder.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        messages: array(
          object({
            correlationId: string().describe(
              'Your own label, to match this message to its result.',
            ),
            itemId: itemIdField,
            recipientId: recipientIdField,
            messageBody: string()
              .max(1000)
              .describe('The message as plain text, without HTML.'),
            emailCopyToSender: emailCopyToSenderField,
          }),
        )
          .min(1)
          .max(10)
          .describe('The messages to send.'),
      }),
    },
    async function addMemberMessagesToBidders({ messages }) {
      const messageContainers = messages.map(
        function toMessageContainer(message) {
          return {
            CorrelationID: message.correlationId,
            ItemID: message.itemId,
            MemberMessage: {
              RecipientID: message.recipientId,
              Body: message.messageBody,
              EmailCopyToSender: message.emailCopyToSender,
            },
          };
        },
      );

      const tradingReply = await client.sendTradingCall(
        'AddMemberMessagesAAQToBidder',
        { AddMemberMessagesAAQToBidderRequestContainer: messageContainers },
      );
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetMemberMessages.html */
  server.registerTool(
    'ebay_get_member_messages',
    {
      description:
        "Lists buyers' messages about the seller's active listings. Give itemId, or both creation times, or all of them. Uses the Trading call GetMemberMessages.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        mailMessageType: choice(['All', 'AskSellerQuestion'])
          .default('All')
          .describe('Which messages to return.'),
        itemId: string().optional().describe('Only messages on this item ID.'),
        messageStatus: choice(['Answered', 'Unanswered'])
          .optional()
          .describe('Only answered or only unanswered messages.'),
        displayToPublic: boolean()
          .optional()
          .describe('True returns only messages shown on the listing.'),
        startCreationTime: string()
          .optional()
          .describe('Earliest creation time, in ISO 8601.'),
        endCreationTime: string()
          .optional()
          .describe('Latest creation time, in ISO 8601.'),
        memberMessageId: string().optional().describe('Only this one message.'),
        senderId: string()
          .optional()
          .describe('Only messages from this eBay user.'),
        pageNumber: pageNumberField,
        entriesPerPage: entriesPerPageField,
      }),
    },
    async function getMemberMessages({
      mailMessageType,
      itemId,
      messageStatus,
      displayToPublic,
      startCreationTime,
      endCreationTime,
      memberMessageId,
      senderId,
      pageNumber,
      entriesPerPage,
    }) {
      const tradingReply = await client.sendTradingCall('GetMemberMessages', {
        MailMessageType: mailMessageType,
        ItemID: itemId,
        MessageStatus: messageStatus,
        DisplayToPublic: displayToPublic,
        StartCreationTime: startCreationTime,
        EndCreationTime: endCreationTime,
        MemberMessageID: memberMessageId,
        SenderID: senderId,
        Pagination: { EntriesPerPage: entriesPerPage, PageNumber: pageNumber },
      });
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetMyMessages.html */
  server.registerTool(
    'ebay_get_my_messages',
    {
      description:
        "Reads the seller's My Messages inbox: folders, message headers, or full messages. Full text needs messageIds or folderId. Uses the Trading call GetMyMessages.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        detailLevel: choice([
          'ReturnSummary',
          'ReturnHeaders',
          'ReturnMessages',
        ])
          .default('ReturnHeaders')
          .describe(
            'ReturnSummary gives counts and folder IDs, ReturnHeaders leaves out the text, ReturnMessages gives the full text.',
          ),
        messageIds: messageIdsField.optional(),
        externalMessageIds: array(string())
          .max(10)
          .optional()
          .describe('Up to 10 external message IDs, on the US site only.'),
        folderId: number()
          .int()
          .optional()
          .describe('Only messages in this folder.'),
        startTime: string()
          .optional()
          .describe('Earliest send time, in ISO 8601.'),
        endTime: string().optional().describe('Latest send time, in ISO 8601.'),
        includeHighPriorityMessageOnly: boolean()
          .optional()
          .describe('True returns only high priority messages.'),
        pageNumber: pageNumberField,
        entriesPerPage: entriesPerPageField,
      }),
    },
    async function getMyMessages({
      detailLevel,
      messageIds,
      externalMessageIds,
      folderId,
      startTime,
      endTime,
      includeHighPriorityMessageOnly,
      pageNumber,
      entriesPerPage,
    }) {
      let messageIdList: Record<string, string[]> | undefined;
      let externalMessageIdList: Record<string, string[]> | undefined;

      if (messageIds != null) {
        messageIdList = { MessageID: messageIds };
      }

      if (externalMessageIds != null) {
        externalMessageIdList = { ExternalMessageID: externalMessageIds };
      }

      const tradingReply = await client.sendTradingCall('GetMyMessages', {
        DetailLevel: detailLevel,
        MessageIDs: messageIdList,
        ExternalMessageIDs: externalMessageIdList,
        FolderID: folderId,
        StartTime: startTime,
        EndTime: endTime,
        IncludeHighPriorityMessageOnly: includeHighPriorityMessageOnly,
        Pagination: { EntriesPerPage: entriesPerPage, PageNumber: pageNumber },
      });
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/ReviseMyMessages.html */
  server.registerTool(
    'ebay_revise_my_messages',
    {
      description:
        'Marks up to 10 messages read or unread, flags them, or moves them to a folder. Give at least one of read, flagged, or folderId. Uses the Trading call ReviseMyMessages.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        messageIds: messageIdsField,
        read: boolean().optional().describe('True marks read, false unread.'),
        flagged: boolean()
          .optional()
          .describe('True flags, false removes the flag.'),
        folderId: number()
          .int()
          .optional()
          .describe('The folder to move the messages to.'),
      }),
    },
    async function reviseMyMessages({ messageIds, read, flagged, folderId }) {
      const tradingReply = await client.sendTradingCall('ReviseMyMessages', {
        MessageIDs: { MessageID: messageIds },
        Read: read,
        Flagged: flagged,
        FolderID: folderId,
      });
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/ReviseMyMessagesFolders.html */
  server.registerTool(
    'ebay_revise_my_messages_folders',
    {
      description:
        'Adds, renames, or removes custom My Messages folders, up to 10 in total. Removing cannot be undone, so ask the seller first. Uses the Trading call ReviseMyMessagesFolders.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        operation: choice(['Display', 'Rename', 'Remove']).describe(
          'Display adds a folder.',
        ),
        folderIds: array(number().int())
          .optional()
          .describe('The folders to rename or remove.'),
        folderNames: array(string())
          .optional()
          .describe(
            'The new names, for Display and Rename. For Rename, keep the order of folderIds.',
          ),
      }),
    },
    async function reviseMyMessagesFolders({
      operation,
      folderIds,
      folderNames,
    }) {
      const tradingReply = await client.sendTradingCall(
        'ReviseMyMessagesFolders',
        {
          Operation: operation,
          FolderID: folderIds,
          FolderName: folderNames,
        },
      );
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/DeleteMyMessages.html */
  server.registerTool(
    'ebay_delete_my_messages',
    {
      description:
        'Deletes up to 10 messages from My Messages. It cannot be undone, so ask the seller first. Uses the Trading call DeleteMyMessages.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        messageIds: messageIdsField,
      }),
    },
    async function deleteMyMessages({ messageIds }) {
      const tradingReply = await client.sendTradingCall('DeleteMyMessages', {
        MessageIDs: { MessageID: messageIds },
      });
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetMessagePreferences.html */
  server.registerTool(
    'ebay_get_message_preferences',
    {
      description:
        "Returns a seller's Ask Seller a Question subjects. Uses the Trading call GetMessagePreferences.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        sellerId: string().describe('The eBay user ID of the seller.'),
      }),
    },
    async function getMessagePreferences({ sellerId }) {
      const tradingReply = await client.sendTradingCall(
        'GetMessagePreferences',
        { SellerID: sellerId, IncludeASQPreferences: true },
      );
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/SetMessagePreferences.html */
  server.registerTool(
    'ebay_set_message_preferences',
    {
      description:
        "Replaces the seller's custom Ask Seller a Question subjects, or resets them to eBay's defaults. Give subjects or resetDefaultSubjects, not both. Uses the Trading call SetMessagePreferences.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        subjects: array(string())
          .max(9)
          .optional()
          .describe('Up to 9 subjects, in the order buyers see them.'),
        resetDefaultSubjects: boolean()
          .optional()
          .describe('True removes all custom subjects.'),
      }),
    },
    async function setMessagePreferences({ subjects, resetDefaultSubjects }) {
      const tradingReply = await client.sendTradingCall(
        'SetMessagePreferences',
        {
          ASQPreferences: {
            Subject: subjects,
            ResetDefaultSubjects: resetDefaultSubjects,
          },
        },
      );
      return createToolReply(tradingReply);
    },
  );
}
