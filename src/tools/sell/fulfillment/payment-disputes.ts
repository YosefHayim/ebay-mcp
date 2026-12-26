import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { FULFILLMENT_API_PATH } from './request-parts.js';

export function registerPaymentDisputeTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/fulfillment/resources/payment_dispute/methods/getPaymentDispute */
  server.registerTool(
    'ebay_get_payment_dispute',
    {
      description:
        'This method retrieves detailed information on a specific payment dispute.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        paymentDisputeId: string()
          .min(1)
          .describe(
            'This parameter is used to specify the unique identifier of the payment dispute being retrieved.',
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
        'This method retrieve a log of activity for a payment dispute.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        paymentDisputeId: string()
          .min(1)
          .describe(
            'This parameter is used to specify the unique identifier of the payment dispute associated with the activity log being retrieved.',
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
        'This method is used retrieve one or more payment disputes filed against the seller.',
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
            'The open_date_from and/or open_date_to date filters are used if the seller wishes to retrieve payment disputes opened within a specific date range.',
          ),
        openDateTo: string()
          .optional()
          .describe(
            'The open_date_from and/or open_date_to date filters are used if the seller wishes to retrieve payment disputes opened within a specific date range.',
          ),
        paymentDisputeStatus: string()
          .optional()
          .describe(
            'This filter is used if the seller wishes to only retrieve payment disputes in one or more specific states.',
          ),
        limit: string()
          .optional()
          .describe(
            'The value passed in this query parameter sets the maximum number of payment disputes to return per page of data.',
          ),
        offset: string()
          .optional()
          .describe(
            'This field is used to specify the number of records to skip in the result set before returning the first payment dispute in the paginated response.',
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
        'This method is used if the seller wishes to contest a payment dispute initiated by the buyer.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        paymentDisputeId: string()
          .min(1)
          .describe(
            'This parameter is used to specify the unique identifier of the payment dispute being contested.',
          ),
        contestPaymentDisputeRequest: looseObject({})
          .optional()
          .describe(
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
        'This method is used if the seller wishes to accept a payment dispute.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        paymentDisputeId: string()
          .min(1)
          .describe(
            'This parameter is used to specify the unique identifier of the payment dispute being accepted.',
          ),
        acceptPaymentDisputeRequest: looseObject({})
          .optional()
          .describe(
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
        'This method is used by the seller to add one or more evidence files to address a payment dispute initiated by the buyer.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        paymentDisputeId: string()
          .min(1)
          .describe(
            'This parameter is used to specify the unique identifier of the contested payment dispute for which the seller wishes to add evidence files.',
          ),
        addEvidencePaymentDisputeRequest: looseObject({})
          .optional()
          .describe(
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
        'This method is used by the seller to update an existing evidence set for a payment dispute with one or more evidence files.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        paymentDisputeId: string()
          .min(1)
          .describe(
            'This parameter is used to specify the unique identifier of the contested payment dispute for which the user plans to update the evidence set.',
          ),
        updateEvidencePaymentDisputeRequest: looseObject({})
          .optional()
          .describe(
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
        filePath: string()
          .min(1)
          .describe(
            'The path of the local file to upload. It must be inside a folder listed in EBAY_MCP_MEDIA_DIRS.',
          ),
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
