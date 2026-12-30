import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { ACCOUNT_API_PATH } from './api-path.js';

export function registerSalesTaxTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/account/resources/sales_tax/methods/bulkCreateOrReplaceSalesTax */
  server.registerTool(
    'ebay_bulk_create_or_replace_sales_tax',
    {
      description:
        'Creates or replaces several sales tax table entries on the live account. US and Canada only; in the US only AS, GU, MP, PW and VI.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        bulkSalesTaxInput: looseObject({}).describe(
          'eBay BulkSalesTaxInput, such as {"salesTaxInputList": [{"countryCode": "US", "salesTaxJurisdictionId": "GU", "salesTaxPercentage": "4", "shippingAndHandlingTaxed": false}]}.',
        ),
      }),
    },
    async function bulkCreateOrReplaceSalesTax({ bulkSalesTaxInput }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${ACCOUNT_API_PATH}/bulk_create_or_replace_sales_tax`,
        tokenKind: 'user',
        document: bulkSalesTaxInput,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/resources/sales_tax/methods/getSalesTax */
  server.registerTool(
    'ebay_get_sales_tax',
    {
      description:
        "Returns the seller's sales tax table entry for one jurisdiction.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        countryCode: string()
          .min(1)
          .describe('Two-letter country code: US or CA.'),
        jurisdictionId: string()
          .min(1)
          .describe(
            'Jurisdiction ID from ebay_get_sales_tax_jurisdictions. For US only AS, GU, MP, PW or VI.',
          ),
      }),
    },
    async function getSalesTax({ countryCode, jurisdictionId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ACCOUNT_API_PATH}/sales_tax/${encodeURIComponent(countryCode)}/${encodeURIComponent(jurisdictionId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/resources/sales_tax/methods/createOrReplaceSalesTax */
  server.registerTool(
    'ebay_create_or_replace_sales_tax',
    {
      description:
        'Creates or replaces the sales tax rate of one jurisdiction on the live account. US and Canada only; in the US only AS, GU, MP, PW and VI.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        countryCode: string()
          .min(1)
          .describe('Two-letter country code: US or CA.'),
        jurisdictionId: string()
          .min(1)
          .describe(
            'Jurisdiction ID from ebay_get_sales_tax_jurisdictions. For US only AS, GU, MP, PW or VI.',
          ),
        salesTaxBase: looseObject({}).describe(
          'eBay SalesTaxBase, such as {"salesTaxPercentage": "4", "shippingAndHandlingTaxed": false}.',
        ),
      }),
    },
    async function createOrReplaceSalesTax({
      countryCode,
      jurisdictionId,
      salesTaxBase,
    }) {
      const ebayReply = await client.sendRequest({
        method: 'PUT',
        path: `${ACCOUNT_API_PATH}/sales_tax/${encodeURIComponent(countryCode)}/${encodeURIComponent(jurisdictionId)}`,
        tokenKind: 'user',
        document: salesTaxBase,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/resources/sales_tax/methods/deleteSalesTax */
  server.registerTool(
    'ebay_delete_sales_tax',
    {
      description:
        'Deletes the sales tax table entry of one jurisdiction from the live account.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        countryCode: string()
          .min(1)
          .describe('Two-letter country code: US or CA.'),
        jurisdictionId: string()
          .min(1)
          .describe(
            'Jurisdiction ID of the entry to delete, from ebay_get_sales_taxes.',
          ),
      }),
    },
    async function deleteSalesTax({ countryCode, jurisdictionId }) {
      const ebayReply = await client.sendRequest({
        method: 'DELETE',
        path: `${ACCOUNT_API_PATH}/sales_tax/${encodeURIComponent(countryCode)}/${encodeURIComponent(jurisdictionId)}`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/resources/sales_tax/methods/getSalesTaxes */
  server.registerTool(
    'ebay_get_sales_taxes',
    {
      description:
        'Use this call to retrieve all sales tax table entries that the seller has defined for a specific country.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        countryCode: string()
          .min(1)
          .describe('Two-letter country code: US or CA.'),
      }),
    },
    async function getSalesTaxes({ countryCode }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ACCOUNT_API_PATH}/sales_tax`,
        tokenKind: 'user',
        query: { country_code: countryCode },
      });
      return createToolReply(ebayReply);
    },
  );
}
