import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';

const LOGISTICS_API_PATH = '/sell/logistics/v1_beta';

function registerShipmentTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/sell/logistics/resources/shipment/methods/cancelShipment */
  server.registerTool(
    'ebay_cancel_shipment',
    {
      description:
        'This method cancels the shipment associated with the specified shipment ID and the associated shipping label is deleted.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        shipmentId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned ID of the shipment to be canceled.',
          ),
      }),
    },
    async function cancelShipment({ shipmentId }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${LOGISTICS_API_PATH}/shipment/${encodeURIComponent(shipmentId)}/cancel`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/logistics/resources/shipment/methods/createFromShippingQuote */
  server.registerTool(
    'ebay_create_from_shipping_quote',
    {
      description:
        'This method creates a shipment based on the shippingQuoteId and rateId values supplied in the request.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        createShipmentFromQuoteRequest: looseObject({}).describe(
          'eBay CreateShipmentFromQuoteRequest, such as {"shippingQuoteId": "<quote ID>", "rateId": "<rate ID from that quote>"}.',
        ),
      }),
    },
    async function createFromShippingQuote({ createShipmentFromQuoteRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${LOGISTICS_API_PATH}/shipment/create_from_shipping_quote`,
        tokenKind: 'user',
        document: createShipmentFromQuoteRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/logistics/resources/shipment/methods/getShipment */
  server.registerTool(
    'ebay_get_shipment',
    {
      description:
        'This method retrieves the shipment details for the specified shipment ID.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        shipmentId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned identifier of the shipment you want to retrieve.',
          ),
      }),
    },
    async function getShipment({ shipmentId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${LOGISTICS_API_PATH}/shipment/${encodeURIComponent(shipmentId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/logistics/resources/shipment/methods/downloadLabelFile */
  server.registerTool(
    'ebay_download_label_file',
    {
      description:
        'Downloads the PDF shipping label of a shipment into EBAY_DOWNLOAD_FOLDER and returns the saved file path.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
      },
      inputSchema: object({
        shipmentId: string().min(1).describe('The ID of the shipment.'),
      }),
    },
    async function downloadLabelFile({ shipmentId }) {
      const savedFilePath = await client.downloadFile(
        {
          method: 'GET',
          path: `${LOGISTICS_API_PATH}/shipment/${encodeURIComponent(shipmentId)}/download_label_file`,
          tokenKind: 'user',
          extraHeaders: { Accept: 'application/pdf' },
        },
        `${shipmentId}-label.pdf`,
      );
      return { content: [{ type: 'text', text: savedFilePath }] };
    },
  );
}

function registerShippingQuoteTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/logistics/resources/shipping_quote/methods/createShippingQuote */
  server.registerTool(
    'ebay_create_shipping_quote',
    {
      description:
        'Returns live shipping rates for one package, from its size, weight and two addresses. Only USPS rates are supported. It buys nothing: ebay_create_from_shipping_quote buys the label.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        shippingQuoteRequest: looseObject({}).describe(
          'eBay ShippingQuoteRequest, such as {"orders": [{"channel": "EBAY", "orderId": "<order ID>"}], "packageSpecification": {"weight": {"unit": "POUND", "value": "2"}, "dimensions": {"unit": "INCH", "length": "10", "width": "8", "height": "4"}}, "shipFrom": {"fullName": "Jane Doe", "primaryPhone": {"phoneNumber": "5550100"}, "contactAddress": {"addressLine1": "123 Example Street", "city": "Austin", "stateOrProvince": "TX", "postalCode": "78701", "countryCode": "US"}}}. Add shipTo in the same shape as shipFrom.',
        ),
      }),
    },
    async function createShippingQuote({ shippingQuoteRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${LOGISTICS_API_PATH}/shipping_quote`,
        tokenKind: 'user',
        document: shippingQuoteRequest,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/logistics/resources/shipping_quote/methods/getShippingQuote */
  server.registerTool(
    'ebay_get_shipping_quote',
    {
      description:
        'This method retrieves the complete details of the shipping quote associated with the specified shippingQuoteId value.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        shippingQuoteId: string()
          .min(1)
          .describe(
            'This path parameter specifies the unique eBay-assigned ID of the shipping quote you want to retrieve.',
          ),
      }),
    },
    async function getShippingQuote({ shippingQuoteId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${LOGISTICS_API_PATH}/shipping_quote/${encodeURIComponent(shippingQuoteId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );
}

export function registerSellLogisticsTools(
  server: McpServer,
  client: EbayClient,
): void {
  registerShipmentTools(server, client);
  registerShippingQuoteTools(server, client);
}
