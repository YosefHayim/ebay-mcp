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
        'This method creates or updates multiple sales-tax table entries.',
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
        'This call retrieves the current sales-tax table entry for a specific tax jurisdiction.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        countryCode: string()
          .min(1)
          .describe(
            'This path parameter specifies the two-letter ISO 3166 code for the country whose sales tax table you want to retrieve.',
          ),
        jurisdictionId: string()
          .min(1)
          .describe(
            'This path parameter specifies the ID of the sales tax jurisdiction for the tax table entry to be retrieved.',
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
        'This method creates or updates a sales-tax table entry for a jurisdiction.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        countryCode: string()
          .min(1)
          .describe(
            'This path parameter specifies the two-letter ISO 3166 code for the country for which you want to create a sales tax table entry.',
          ),
        jurisdictionId: string()
          .min(1)
          .describe(
            'This path parameter specifies the ID of the tax jurisdiction for the table entry to be created.',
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
        'This call deletes a sales-tax table entry for a jurisdiction.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        countryCode: string()
          .min(1)
          .describe(
            'This path parameter specifies the two-letter ISO 3166 code for the country whose sales tax table entry you want to delete.',
          ),
        jurisdictionId: string()
          .min(1)
          .describe(
            'This path parameter specifies the ID of the sales tax jurisdiction whose table entry you want to delete.',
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
          .describe(
            'This path parameter specifies the two-letter ISO 3166 code for the country whose tax table you want to retrieve.',
          ),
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
