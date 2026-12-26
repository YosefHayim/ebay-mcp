import type { McpServer } from '@modelcontextprotocol/server';
import { array, object, string } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { BUSINESS_ERROR } from '../../ebay/graphql-reply.js';
import { createToolReply } from '../tool-reply.js';

/** The inquiry as it is after the action. */
const INQUIRY = `
      orderInquiry {
        ... on ItemNotReceivedInquiry {
          inquiryId
          status {
            ... on OrderInquiryOpen { code displayText }
            ... on OrderInquiryClosed { code displayText }
          }
        }
      }`;

const INQUIRY_ERRORS = `
    ${BUSINESS_ERROR}
    ... on OrderInquiryActionNotPermittedError { availableActions { code displayText } }`;

const VIOLATIONS = 'violations { code displayMessage }';

const PROCESS_INQUIRY_REFUND_MUTATION = `
mutation ProcessOrderInquiryRefund($input: ProcessOrderInquiryRefundInput!) {
  processOrderInquiryRefund(input: $input) {
    __typename
    ... on ProcessOrderInquiryRefundSuccess { ${INQUIRY} }
    ${INQUIRY_ERRORS}
  }
}`;

const PROVIDE_SHIPMENT_INFO_MUTATION = `
mutation ProvideShipmentInfo($input: ProvideShipmentInfoForItemNotReceivedInquiryInput!) {
  provideShipmentInfoForItemNotReceivedInquiry(input: $input) {
    __typename
    ... on ProvideShipmentInfoForItemNotReceivedInquirySuccess { ${INQUIRY} }
    ${INQUIRY_ERRORS}
    ... on ProvideShipmentInfoForInquiryInputValidationError { ${VIOLATIONS} }
  }
}`;

const SEND_INQUIRY_MESSAGE_MUTATION = `
mutation SendOrderInquiryMessage($input: SendOrderInquiryMessageInput!) {
  sendOrderInquiryMessage(input: $input) {
    __typename
    ... on SendOrderInquiryMessageSuccess { ${INQUIRY} }
    ${INQUIRY_ERRORS}
    ... on SendOrderInquiryMessageInputValidationError { ${VIOLATIONS} }
  }
}`;

const SUBMIT_INQUIRY_REFERRAL_MUTATION = `
mutation SubmitOrderInquiryReferral($input: SubmitOrderInquiryReferralInput!) {
  submitOrderInquiryReferral(input: $input) {
    __typename
    ... on SubmitOrderInquiryReferralSuccess { ${INQUIRY} }
    ${INQUIRY_ERRORS}
    ... on SubmitOrderInquiryReferralInputValidationError { ${VIOLATIONS} }
  }
}`;

const inquiryIdField = string()
  .min(1)
  .describe(
    'The inquiry ID, from sellerOrderInquiries in ebay_run_graphql_query.',
  );

export function registerSellInquiryTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://github.com/eBay/public-api-migration-skills/blob/main/skills/order-management/references/operations/processOrderInquiryRefund_doc.md */
  server.registerTool(
    'ebay_process_order_inquiry_refund',
    {
      description:
        "Gives the buyer a full refund for an item that never arrived, with the seller's money. It cannot be undone, so ask the seller first. Needs the sell.inquiry scope.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({ inquiryId: inquiryIdField }),
    },
    async function processOrderInquiryRefund({ inquiryId }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'processOrderInquiryRefund',
        query: PROCESS_INQUIRY_REFUND_MUTATION,
        input: { inquiryId },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://github.com/eBay/public-api-migration-skills/blob/main/skills/order-management/references/operations/provideShipmentInfoForItemNotReceivedInquiry_doc.md */
  server.registerTool(
    'ebay_provide_shipment_info_for_item_not_received_inquiry',
    {
      description:
        'Answers a buyer whose item has not arrived with the tracking numbers of the package. Needs the sell.inquiry scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        inquiryId: inquiryIdField,
        trackings: array(
          object({
            trackingNumber: string()
              .min(1)
              .describe('The tracking number of the package.'),
            shippingCarrier: object({
              carrierCode: string()
                .min(1)
                .describe(
                  "eBay's carrier code, such as UPS, or UNSUPPORTED for others.",
                ),
              unsupportedCarrierName: string()
                .optional()
                .describe(
                  'The carrier name, only when carrierCode is UNSUPPORTED.',
                ),
            }).describe('The company that shipped the package.'),
          }),
        )
          .min(1)
          .describe('One entry per package.'),
      }),
    },
    async function provideShipmentInfoForItemNotReceivedInquiry({
      inquiryId,
      trackings,
    }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'provideShipmentInfoForItemNotReceivedInquiry',
        query: PROVIDE_SHIPMENT_INFO_MUTATION,
        input: { inquiryId, trackings },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://github.com/eBay/public-api-migration-skills/blob/main/skills/order-management/references/operations/sendOrderInquiryMessage_doc.md */
  server.registerTool(
    'ebay_send_order_inquiry_message',
    {
      description:
        'Sends the buyer a message about an item that has not arrived. Needs the sell.inquiry scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        inquiryId: inquiryIdField,
        message: string()
          .min(1)
          .max(500)
          .describe('The message, up to 500 characters.'),
      }),
    },
    async function sendOrderInquiryMessage({ inquiryId, message }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'sendOrderInquiryMessage',
        query: SEND_INQUIRY_MESSAGE_MUTATION,
        input: { inquiryId, message },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://github.com/eBay/public-api-migration-skills/blob/main/skills/order-management/references/operations/submitOrderInquiryReferral_doc.md */
  server.registerTool(
    'ebay_submit_order_inquiry_referral',
    {
      description:
        'Asks eBay to step in and decide a missing item case the seller and buyer cannot settle. Needs the sell.inquiry scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        inquiryId: inquiryIdField,
        referralReasonCode: string()
          .min(1)
          .describe(
            'A reason code that this inquiry allows, from the referralReasons of its available actions in orderInquiry.',
          ),
      }),
    },
    async function submitOrderInquiryReferral({
      inquiryId,
      referralReasonCode,
    }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'submitOrderInquiryReferral',
        query: SUBMIT_INQUIRY_REFERRAL_MUTATION,
        input: { inquiryId, referralReasonCode },
      });

      return createToolReply(ebayReply);
    },
  );
}
