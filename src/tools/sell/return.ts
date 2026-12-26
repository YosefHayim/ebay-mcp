import type { McpServer } from '@modelcontextprotocol/server';
import { array, boolean, enum as choice, int, object, string } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { BUSINESS_ERROR } from '../../ebay/graphql-reply.js';
import { createToolReply } from '../tool-reply.js';

/** What every return action answers: the return as it is now, or why eBay refused. */
const RETURN_ANSWER = `
    __typename
    ... on OrderReturn { returnId status { code displayText } }
    ${BUSINESS_ERROR}
    ... on ReturnActionNotPermittedError { availableActions { code displayText } }`;

const VIOLATIONS = 'violations { code displayMessage }';

const APPROVE_RETURN_MUTATION = `
mutation ApproveReturn($input: ApproveReturnInput!) {
  approveReturn(input: $input) {
    ${RETURN_ANSWER}
    ... on ApproveReturnInputValidationError { ${VIOLATIONS} }
  }
}`;

const DECLINE_RETURN_MUTATION = `
mutation DeclineReturn($input: DeclineReturnInput!) {
  declineReturn(input: $input) {
    ${RETURN_ANSWER}
    ... on DeclineReturnInputValidationError { ${VIOLATIONS} }
  }
}`;

const ATTACH_RETURN_LABEL_MUTATION = `
mutation AttachReturnShipmentLabel($input: AttachReturnShipmentLabelInput!) {
  attachReturnShipmentLabel(input: $input) {
    ${RETURN_ANSWER}
    ... on AttachReturnShipmentLabelInputValidationError { ${VIOLATIONS} }
  }
}`;

const RECORD_LABEL_SENT_MUTATION = `
mutation RecordReturnLabelSentOffline($input: RecordReturnLabelSentOfflineInput!) {
  recordReturnLabelSentOffline(input: $input) {
    ${RETURN_ANSWER}
    ... on RecordReturnLabelSentOfflineInputValidationError { ${VIOLATIONS} }
  }
}`;

const PROVIDE_RMA_NUMBER_MUTATION = `
mutation ProvideRmaNumber($input: ProvideRmaNumberInput!) {
  provideRmaNumber(input: $input) {
    ${RETURN_ANSWER}
    ... on ProvideRmaNumberInputValidationError { ${VIOLATIONS} }
  }
}`;

const RECORD_RETURN_RECEIVED_MUTATION = `
mutation RecordReturnReceived($input: RecordReturnReceivedInput!) {
  recordReturnReceived(input: $input) {
    ${RETURN_ANSWER}
  }
}`;

const PROCESS_RETURN_REFUND_MUTATION = `
mutation ProcessReturnRefund($input: ProcessReturnRefundInput!) {
  processReturnRefund(input: $input) {
    ${RETURN_ANSWER}
    ... on ProcessReturnRefundInputValidationError { ${VIOLATIONS} }
  }
}`;

const PROPOSE_PARTIAL_REFUND_MUTATION = `
mutation ProposeKeepItemWithPartialRefund($input: ProposeKeepItemWithPartialRefundInput!) {
  proposeKeepItemWithPartialRefund(input: $input) {
    ${RETURN_ANSWER}
    ... on ProposeKeepItemWithPartialRefundInputValidationError { ${VIOLATIONS} }
  }
}`;

const SEND_RETURN_MESSAGE_MUTATION = `
mutation SendReturnMessage($input: SendReturnMessageInput!) {
  sendReturnMessage(input: $input) {
    ${RETURN_ANSWER}
    ... on SendReturnMessageInputValidationError { ${VIOLATIONS} }
  }
}`;

const SUBMIT_RETURN_REFERRAL_MUTATION = `
mutation SubmitReturnReferral($input: SubmitReturnReferralInput!) {
  submitReturnReferral(input: $input) {
    ${RETURN_ANSWER}
    ... on SubmitReturnReferralInputValidationError { ${VIOLATIONS} }
  }
}`;

const UPDATE_RMA_PREFERENCE_MUTATION = `
mutation UpdateSellerRmaPreference($input: UpdateSellerRmaPreferenceInput!) {
  updateSellerRmaPreference(input: $input) {
    __typename
    ... on SellerReturnPreferences { listingMarketplace rmaPreference { preferenceStatus } }
    ${BUSINESS_ERROR}
  }
}`;

const returnIdField = string()
  .min(1)
  .describe(
    'The return ID, from sellerOrderReturns in ebay_run_graphql_query.',
  );

const returnLineItemIdField = string()
  .min(1)
  .describe('The ID of one item in the return, from orderReturn.');

const shippingCarrierField = object({
  carrierCode: string()
    .min(1)
    .describe("eBay's carrier code, such as UPS, or UNSUPPORTED for others."),
  unsupportedCarrierName: string()
    .optional()
    .describe('The carrier name, only when carrierCode is UNSUPPORTED.'),
}).describe('The company that ships the return.');

export function registerSellReturnTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/develop/api/sell/return#sell-return-mutation-approvereturn */
  server.registerTool(
    'ebay_approve_return',
    {
      description:
        "Approves a buyer's return request, so the buyer can send the item back. Needs the sell.return scope.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        returnId: returnIdField,
        approvalNote: string()
          .min(1)
          .max(500)
          .optional()
          .describe(
            'A note the buyer sees with the approval, up to 500 characters.',
          ),
      }),
    },
    async function approveReturn({ returnId, approvalNote }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'approveReturn',
        query: APPROVE_RETURN_MUTATION,
        input: { returnId, approvalNote },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/return#sell-return-mutation-declinereturn */
  server.registerTool(
    'ebay_decline_return',
    {
      description:
        "Declines a buyer's return request. The buyer can then ask eBay to step in. Needs the sell.return scope.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        returnId: returnIdField,
        declinationNote: string()
          .min(1)
          .max(500)
          .optional()
          .describe(
            'A note the buyer sees with the refusal, up to 500 characters.',
          ),
      }),
    },
    async function declineReturn({ returnId, declinationNote }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'declineReturn',
        query: DECLINE_RETURN_MUTATION,
        input: { returnId, declinationNote },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/return#sell-return-mutation-attachreturnshipmentlabel */
  server.registerTool(
    'ebay_attach_return_shipment_label',
    {
      description:
        'Gives the buyer a shipping label for a return. Upload the label first with ebay_upload_post_order_document. Needs the sell.return scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        returnId: returnIdField,
        returnShipmentLabels: array(
          object({
            documentId: string()
              .min(1)
              .describe('The document ID of the uploaded label.'),
            shippingCarrier: shippingCarrierField,
            trackingNumber: string()
              .optional()
              .describe('The tracking number, when the label has one.'),
          }),
        )
          .min(1)
          .describe('The labels to attach.'),
      }),
    },
    async function attachReturnShipmentLabel({
      returnId,
      returnShipmentLabels,
    }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'attachReturnShipmentLabel',
        query: ATTACH_RETURN_LABEL_MUTATION,
        input: { returnId, returnShipmentLabels },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/return#sell-return-mutation-recordreturnlabelsentoffline */
  server.registerTool(
    'ebay_record_return_label_sent_offline',
    {
      description:
        'Tells eBay that the buyer already got a return label outside eBay, such as by email or in the box. Needs the sell.return scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        returnId: returnIdField,
        offlineReturnLabelChannel: choice([
          'COMMUNICATED_TO_BUYER',
          'RETURN_LABEL_IN_THE_BOX',
        ]).describe('How the buyer got the label.'),
        trackings: array(
          object({
            trackingNumber: string()
              .min(1)
              .describe('The tracking number on the label.'),
            shippingCarrier: shippingCarrierField,
            labelSentAt: string()
              .optional()
              .describe(
                'When the label was sent, such as 2026-12-20T10:00:00Z. eBay uses today when it is left out.',
              ),
          }),
        )
          .optional()
          .describe('Tracking for the label, when there is any.'),
      }),
    },
    async function recordReturnLabelSentOffline({
      returnId,
      offlineReturnLabelChannel,
      trackings,
    }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'recordReturnLabelSentOffline',
        query: RECORD_LABEL_SENT_MUTATION,
        input: { returnId, offlineReturnLabelChannel, trackings },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/return#sell-return-mutation-providermanumber */
  server.registerTool(
    'ebay_provide_rma_number',
    {
      description:
        "Gives the buyer the seller's return authorization (RMA) number, or says that none is needed. Needs the sell.return scope.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        returnId: returnIdField,
        rmaNumber: string()
          .max(100)
          .optional()
          .describe(
            'The RMA number the buyer puts in the package, up to 100 characters.',
          ),
        rmaRequirementWaived: boolean().describe(
          'True when this return needs no RMA number.',
        ),
      }),
    },
    async function provideRmaNumber({
      returnId,
      rmaNumber,
      rmaRequirementWaived,
    }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'provideRmaNumber',
        query: PROVIDE_RMA_NUMBER_MUTATION,
        input: { returnId, rmaNumber, rmaRequirementWaived },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/return#sell-return-mutation-recordreturnreceived */
  server.registerTool(
    'ebay_record_return_received',
    {
      description:
        'Tells eBay that the returned item arrived. Only needed for returns without tracking. Needs the sell.return scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({ returnId: returnIdField }),
    },
    async function recordReturnReceived({ returnId }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'recordReturnReceived',
        query: RECORD_RETURN_RECEIVED_MUTATION,
        input: { returnId },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/return#sell-return-mutation-processreturnrefund */
  server.registerTool(
    'ebay_process_return_refund',
    {
      description:
        "Refunds the buyer for a return with the seller's money. It cannot be undone, so ask the seller first. Without refund withholdings, the refund is full. Needs the sell.return scope.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        returnId: returnIdField,
        returnLineItemRefundWithholdings: array(
          object({
            returnLineItemId: returnLineItemIdField,
            withholdPercentageOnItemPrice: int()
              .min(1)
              .max(99)
              .describe(
                'The part of the item price the seller keeps, 1 to 99.',
              ),
            withholdReturnRefundReason: array(
              choice([
                'RETURNED_IN_DAMAGED_CONDITION',
                'RETURNED_IN_USED_CONDITION',
                'RETURNED_WITH_MISSING_PARTS',
              ]),
            )
              .min(1)
              .describe('Why the seller keeps part of the money.'),
            withholdShippingCostFromRefund: boolean().describe(
              'True to keep the shipping cost too.',
            ),
          }),
        )
          .optional()
          .describe(
            'What the seller keeps when an item came back used, damaged or incomplete.',
          ),
      }),
    },
    async function processReturnRefund({
      returnId,
      returnLineItemRefundWithholdings,
    }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'processReturnRefund',
        query: PROCESS_RETURN_REFUND_MUTATION,
        input: { returnId, returnLineItemRefundWithholdings },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/return#sell-return-mutation-proposekeepitemwithpartialrefund */
  server.registerTool(
    'ebay_propose_keep_item_with_partial_refund',
    {
      description:
        'Offers the buyer part of the money back to keep the item instead of returning it. If the buyer accepts, the seller pays, so ask the seller first. Needs the sell.return scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        returnId: returnIdField,
        keepItemPartialRefundTerms: array(
          object({
            returnLineItemId: returnLineItemIdField,
            itemPriceRefundPercentage: int()
              .min(1)
              .max(99)
              .describe('The part of the item price to give back, 1 to 99.'),
            itemShippingPriceWaived: boolean().describe(
              'True to give back the original shipping cost too.',
            ),
          }),
        )
          .min(1)
          .describe('One offer per item in the return.'),
      }),
    },
    async function proposeKeepItemWithPartialRefund({
      returnId,
      keepItemPartialRefundTerms,
    }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'proposeKeepItemWithPartialRefund',
        query: PROPOSE_PARTIAL_REFUND_MUTATION,
        input: { returnId, keepItemPartialRefundTerms },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/return#sell-return-mutation-sendreturnmessage */
  server.registerTool(
    'ebay_send_return_message',
    {
      description:
        'Sends the buyer a message about a return. Needs the sell.return scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        returnId: returnIdField,
        message: string()
          .min(1)
          .max(500)
          .describe('The message, up to 500 characters.'),
      }),
    },
    async function sendReturnMessage({ returnId, message }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'sendReturnMessage',
        query: SEND_RETURN_MESSAGE_MUTATION,
        input: { returnId, message },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/return#sell-return-mutation-submitreturnreferral */
  server.registerTool(
    'ebay_submit_return_referral',
    {
      description:
        'Asks eBay to step in and decide a return the seller and buyer cannot settle. Needs the sell.return scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        returnId: returnIdField,
        referralReasonCode: string()
          .min(1)
          .describe(
            'A reason code that this return allows, from the referralReasons of its available actions in orderReturn.',
          ),
      }),
    },
    async function submitReturnReferral({ returnId, referralReasonCode }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'submitReturnReferral',
        query: SUBMIT_RETURN_REFERRAL_MUTATION,
        input: { returnId, referralReasonCode },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/return#sell-return-mutation-updatesellerrmapreference */
  server.registerTool(
    'ebay_update_seller_rma_preference',
    {
      description:
        'Sets whether every return on one marketplace needs a return authorization (RMA) number from the seller. Needs the sell.return.preference scope.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        listingMarketplace: string()
          .min(1)
          .describe('The marketplace the setting is for, such as EBAY_US.'),
        preferenceStatus: choice(['ENABLED', 'DISABLED']).describe(
          'ENABLED when returns need an RMA number.',
        ),
      }),
    },
    async function updateSellerRmaPreference({
      listingMarketplace,
      preferenceStatus,
    }) {
      const ebayReply = await client.sendGraphqlCall({
        operationName: 'updateSellerRmaPreference',
        query: UPDATE_RMA_PREFERENCE_MUTATION,
        input: { listingMarketplace, rmaPreference: { preferenceStatus } },
      });

      return createToolReply(ebayReply);
    },
  );
}
