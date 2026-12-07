import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';

import type { EbayClient } from '../ebay/ebay-client.js';

const FULFILLMENT_API_PATH = '/sell/fulfillment/v1';

function registerOrderTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/sell/fulfillment/resources/order/methods/getOrder */
  server.registerTool(
    'ebay_get_order',
    {
      description:
        'Use this call to retrieve the contents of an order based on its unique identifier, orderId.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        fieldGroups: string()
          .optional()
          .describe(
            'This parameter lets you control what is returned in the response.',
          ),
        orderId: string()
          .min(1)
          .describe(
            'This path parameter is used to specify the unique identifier of the order being retrieved.',
          ),
      }),
    },
    async function getOrder({ fieldGroups, orderId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FULFILLMENT_API_PATH}/order/${encodeURIComponent(orderId)}`,
        tokenKind: 'user',
        query: { fieldGroups },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/fulfillment/resources/order/methods/getOrders */
  server.registerTool(
    'ebay_get_orders',
    {
      description:
        'Use this method to search for and retrieve one or more orders based on their creation date, last modification date, or fulfillment status using the filter parameter.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        fieldGroups: string()
          .optional()
          .describe(
            'This parameter lets you control what is returned in the response.',
          ),
        filter: string()
          .optional()
          .describe(
            'One or more comma-separated criteria for narrowing down the collection of orders returned by this call.',
          ),
        limit: string()
          .optional()
          .describe(
            'The number of orders to return per page of the result set. Use this parameter in conjunction with the offset parameter to control the pagination of the output.',
          ),
        offset: string()
          .optional()
          .describe(
            'Specifies the number of orders to skip in the result set before returning the first order in the paginated response.',
          ),
        orderIds: string()
          .optional()
          .describe(
            'A comma-separated list of the unique identifiers of the orders to retrieve (maximum 50).',
          ),
      }),
    },
    async function getOrders({ fieldGroups, filter, limit, offset, orderIds }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FULFILLMENT_API_PATH}/order`,
        tokenKind: 'user',
        query: { fieldGroups, filter, limit, offset, orderIds },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/fulfillment/resources/order/methods/issueRefund */
  server.registerTool(
    'ebay_issue_refund',
    {
      description:
        'Important! Due to EU & UK Payments regulatory requirements, an additional security verification via Digital Signatures is required for certain API calls that are made on behalf of EU/UK sellers, including issueRefund.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        orderId: string()
          .min(1)
          .describe(
            'This path parameter is used to specify the unique identifier of the order associated with a refund.',
          ),
        issueRefundRequest: looseObject({})
          .optional()
          .describe('eBay IssueRefundRequest.'),
      }),
    },
    async function issueRefund({ orderId, issueRefundRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${FULFILLMENT_API_PATH}/order/${encodeURIComponent(orderId)}/issue_refund`,
        tokenKind: 'user',
        document: issueRefundRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerShippingFulfillmentTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/fulfillment/resources/shipping_fulfillment/methods/getShippingFulfillments */
  server.registerTool(
    'ebay_get_shipping_fulfillments',
    {
      description:
        "Use this call to retrieve the contents of all fulfillments currently defined for a specified order based on the order's unique identifier, orderId.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        orderId: string()
          .min(1)
          .describe(
            'This path parameter is used to specify the unique identifier of the order associated with the shipping fulfillments being retrieved.',
          ),
      }),
    },
    async function getShippingFulfillments({ orderId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FULFILLMENT_API_PATH}/order/${encodeURIComponent(orderId)}/shipping_fulfillment`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/fulfillment/resources/shipping_fulfillment/methods/createShippingFulfillment */
  server.registerTool(
    'ebay_create_shipping_fulfillment',
    {
      description:
        "When you group an order's line items into one or more packages, each package requires a corresponding plan for handling, addressing, and shipping; this is a shipping fulfillment.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        orderId: string()
          .min(1)
          .describe(
            'This path parameter is used to specify the unique identifier of the order associated with the shipping fulfillment being created.',
          ),
        shippingFulfillmentDetails: looseObject({}).describe(
          'eBay ShippingFulfillmentDetails.',
        ),
      }),
    },
    async function createShippingFulfillment({
      orderId,
      shippingFulfillmentDetails,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${FULFILLMENT_API_PATH}/order/${encodeURIComponent(orderId)}/shipping_fulfillment`,
        tokenKind: 'user',
        document: shippingFulfillmentDetails,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/fulfillment/resources/shipping_fulfillment/methods/getShippingFulfillment */
  server.registerTool(
    'ebay_get_shipping_fulfillment',
    {
      description:
        "Use this call to retrieve the contents of a fulfillment based on its unique identifier, fulfillmentId (combined with the associated order's orderId).",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        fulfillmentId: string()
          .min(1)
          .describe(
            'This path parameter is used to specify the unique identifier of the shipping fulfillment being retrieved.',
          ),
        orderId: string()
          .min(1)
          .describe(
            'This path parameter is used to specify the unique identifier of the order associated with the shipping fulfillment being retrieved.',
          ),
      }),
    },
    async function getShippingFulfillment({ fulfillmentId, orderId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${FULFILLMENT_API_PATH}/order/${encodeURIComponent(orderId)}/shipping_fulfillment/${encodeURIComponent(fulfillmentId)}`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerPaymentDisputeTools(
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
          .describe('eBay ContestPaymentDisputeRequest.'),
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
          .describe('eBay AcceptPaymentDisputeRequest.'),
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
          .describe('eBay AddEvidencePaymentDisputeRequest.'),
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
          .describe('eBay UpdateEvidencePaymentDisputeRequest.'),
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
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
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

export function registerSellFulfillmentTools(
  server: McpServer,
  client: EbayClient,
): void {
  registerOrderTools(server, client);
  registerShippingFulfillmentTools(server, client);
  registerPaymentDisputeTools(server, client);
}
