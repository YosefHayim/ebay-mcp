import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string, int } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { FULFILLMENT_API_PATH } from './api-path.js';
import { uploadFilePathField } from '../../upload-file-path-field.js';

export function registerPaymentDisputeTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/fulfillment/resources/payment_dispute/methods/getPaymentDispute */
  server.registerTool(
    'ebay_get_payment_dispute',
    {
      description:
        'Returns one payment dispute: status, amount, reason, line items, evidence and the responses open to the seller.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        paymentDisputeId: string()
          .min(1)
          .describe(
            'The payment dispute ID, from ebay_get_payment_dispute_summaries.',
          ),
      }),
    },
    async function getPaymentDispute({ paymentDisputeId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FULFILLMENT_API_PATH}/payment_dispute/${encodeURIComponent(paymentDisputeId)}`,
        tokenKind: 'user',
        host: 'apiz',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/fulfillment/resources/payment_dispute/methods/getActivities */
  server.registerTool(
    'ebay_get_activities',
    {
      description:
        'Returns the timestamped history of one payment dispute, from creation to resolution.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        paymentDisputeId: string()
          .min(1)
          .describe(
            'The payment dispute ID, from ebay_get_payment_dispute_summaries.',
          ),
      }),
    },
    async function getActivities({ paymentDisputeId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FULFILLMENT_API_PATH}/payment_dispute/${encodeURIComponent(paymentDisputeId)}/activity`,
        tokenKind: 'user',
        host: 'apiz',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/fulfillment/resources/payment_dispute/methods/getPaymentDisputeSummaries */
  server.registerTool(
    'ebay_get_payment_dispute_summaries',
    {
      description:
        'Lists payment disputes filed against the seller. Without filters, all open and recently closed ones.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        orderId: string()
          .optional()
          .describe(
            'This filter is used if the seller wishes to retrieve one or more payment disputes filed against a specific order.',
          ),
        buyerUsername: string()
          .optional()
          .describe(
            'This filter is used if the seller wishes to retrieve one or more payment disputes opened by a specific buyer.',
          ),
        openDateFrom: string()
          .optional()
          .describe(
            'Disputes opened from this UTC time, such as 2019-08-04T19:09:02.768Z. Up to 18 months back; the range is at most 90 days.',
          ),
        openDateTo: string()
          .optional()
          .describe(
            'Disputes opened up to this UTC time, such as 2019-08-04T19:09:02.768Z. At most 90 days after openDateFrom.',
          ),
        paymentDisputeStatus: string()
          .optional()
          .describe(
            'This filter is used if the seller wishes to only retrieve payment disputes in one or more specific states.',
          ),
        limit: int()
          .min(1)
          .max(200)
          .optional()
          .describe('Disputes per page, from 1 to 200. Default 200.'),
        offset: int()
          .min(0)
          .optional()
          .describe(
            'Number of disputes to skip before the first one. Default 0.',
          ),
      }),
    },
    async function getPaymentDisputeSummaries({
      orderId,
      buyerUsername,
      openDateFrom,
      openDateTo,
      paymentDisputeStatus,
      limit,
      offset,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FULFILLMENT_API_PATH}/payment_dispute_summary`,
        tokenKind: 'user',
        host: 'apiz',
        query: {
          order_id: orderId,
          buyer_username: buyerUsername,
          open_date_from: openDateFrom,
          open_date_to: openDateTo,
          payment_dispute_status: paymentDisputeStatus,
          limit,
          offset,
        },
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/fulfillment/resources/payment_dispute/methods/contestPaymentDispute */
  server.registerTool(
    'ebay_contest_payment_dispute',
    {
      description:
        "Contests a buyer's payment dispute on the live account. Add all evidence first: none can be added or updated after this.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        paymentDisputeId: string()
          .min(1)
          .describe(
            'The ID of the dispute to contest, from ebay_get_payment_dispute_summaries.',
          ),
        contestPaymentDisputeRequest: looseObject({}).describe(
          'eBay ContestPaymentDisputeRequest. Required: revision (from the dispute), and returnAddress if the reason is SIGNIFICANTLY_NOT_AS_DESCRIBED. Such as {"revision": 1}.',
        ),
      }),
    },
    async function contestPaymentDispute({
      paymentDisputeId,
      contestPaymentDisputeRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${FULFILLMENT_API_PATH}/payment_dispute/${encodeURIComponent(paymentDisputeId)}/contest`,
        tokenKind: 'user',
        host: 'apiz',
        document: contestPaymentDisputeRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/fulfillment/resources/payment_dispute/methods/acceptPaymentDispute */
  server.registerTool(
    'ebay_accept_payment_dispute',
    {
      description:
        "Accepts a buyer's payment dispute on the live account, instead of contesting it.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        paymentDisputeId: string()
          .min(1)
          .describe(
            'The ID of the dispute to accept, from ebay_get_payment_dispute_summaries.',
          ),
        acceptPaymentDisputeRequest: looseObject({}).describe(
          'eBay AcceptPaymentDisputeRequest. Required: revision (from the dispute). Such as {"revision": 1}.',
        ),
      }),
    },
    async function acceptPaymentDispute({
      paymentDisputeId,
      acceptPaymentDisputeRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${FULFILLMENT_API_PATH}/payment_dispute/${encodeURIComponent(paymentDisputeId)}/accept`,
        tokenKind: 'user',
        host: 'apiz',
        document: acceptPaymentDisputeRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/fulfillment/resources/payment_dispute/methods/addEvidence */
  server.registerTool(
    'ebay_add_evidence',
    {
      description:
        'Adds evidence files to a payment dispute as a new evidence set. Upload them first with ebay_upload_evidence_file. Not possible once contested.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        paymentDisputeId: string()
          .min(1)
          .describe(
            'The payment dispute ID, from ebay_get_payment_dispute_summaries.',
          ),
        addEvidencePaymentDisputeRequest: looseObject({}).describe(
          'eBay AddEvidencePaymentDisputeRequest. Required: files. Such as {"evidenceType": "PROOF_OF_DELIVERY", "files": [{"fileId": "<id>"}], "lineItems": [{"itemId": "<id>", "lineItemId": "<id>"}]}.',
        ),
      }),
    },
    async function addEvidence({
      paymentDisputeId,
      addEvidencePaymentDisputeRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${FULFILLMENT_API_PATH}/payment_dispute/${encodeURIComponent(paymentDisputeId)}/add_evidence`,
        tokenKind: 'user',
        host: 'apiz',
        document: addEvidencePaymentDisputeRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/fulfillment/resources/payment_dispute/methods/updateEvidence */
  server.registerTool(
    'ebay_update_evidence',
    {
      description:
        'Adds files to an existing evidence set of a payment dispute. Upload them first with ebay_upload_evidence_file. Not possible once contested.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        paymentDisputeId: string()
          .min(1)
          .describe(
            'The payment dispute ID, from ebay_get_payment_dispute_summaries.',
          ),
        updateEvidencePaymentDisputeRequest: looseObject({}).describe(
          'eBay UpdateEvidencePaymentDisputeRequest. Required: files, lineItems. Such as {"evidenceId": "<id>", "evidenceType": "PROOF_OF_DELIVERY", "files": [{"fileId": "<id>"}], "lineItems": [{"itemId": "<id>", "lineItemId": "<id>"}]}.',
        ),
      }),
    },
    async function updateEvidence({
      paymentDisputeId,
      updateEvidencePaymentDisputeRequest,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${FULFILLMENT_API_PATH}/payment_dispute/${encodeURIComponent(paymentDisputeId)}/update_evidence`,
        tokenKind: 'user',
        host: 'apiz',
        document: updateEvidencePaymentDisputeRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/fulfillment/resources/payment_dispute/methods/fetchEvidenceContent */
  server.registerTool(
    'ebay_fetch_evidence_content',
    {
      description:
        'Downloads one evidence file of a payment dispute into EBAY_DOWNLOAD_FOLDER and returns the saved file path.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
      },
      inputSchema: object({
        paymentDisputeId: string()
          .min(1)
          .describe('The ID of the payment dispute.'),
        evidenceId: string().min(1).describe('The ID of the evidence set.'),
        fileId: string().min(1).describe('The ID of the evidence file.'),
      }),
    },
    async function fetchEvidenceContent({
      paymentDisputeId,
      evidenceId,
      fileId,
    }) {
      const savedFilePath = await client.downloadFile(
        {
          method: 'GET',
          path: `${FULFILLMENT_API_PATH}/payment_dispute/${encodeURIComponent(paymentDisputeId)}/fetch_evidence_content`,
          tokenKind: 'user',
          host: 'apiz',
          query: { evidence_id: evidenceId, file_id: fileId },
        },
        fileId,
      );
      return { content: [{ type: 'text', text: savedFilePath }] };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/fulfillment/resources/payment_dispute/methods/uploadEvidenceFile */
  server.registerTool(
    'ebay_upload_evidence_file',
    {
      description:
        'Uploads a local JPEG or PNG evidence file for a payment dispute and returns its file ID.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        paymentDisputeId: string()
          .min(1)
          .describe('The ID of the payment dispute.'),
        filePath: uploadFilePathField,
      }),
    },
    async function uploadEvidenceFile({ paymentDisputeId, filePath }) {
      const ebayReply = await client.uploadFile(
        {
          method: 'POST',
          path: `${FULFILLMENT_API_PATH}/payment_dispute/${encodeURIComponent(paymentDisputeId)}/upload_evidence_file`,
          tokenKind: 'user',
          host: 'apiz',
        },
        {
          filePath,
          formFieldName: 'file',
          // @see https://developer.ebay.com/api-docs/sell/fulfillment/resources/payment_dispute/methods/uploadEvidenceFile names JPEG and PNG and no size limit.
          uploadLimits: {
            fileExtensions: ['.jpg', '.jpeg', '.png'],
            maxFileBytes: null,
          },
        },
      );
      return createToolReply(ebayReply);
    },
  );
}
