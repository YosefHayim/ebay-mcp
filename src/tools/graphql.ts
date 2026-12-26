import type { McpServer } from '@modelcontextprotocol/server';
import { Kind, parse } from 'graphql';
import { enum as choice, object, record, string, unknown } from 'zod';

import type { EbayClient } from '../ebay/client.js';
import { GRAPHQL_PATH } from '../ebay/graphql-reply.js';
import { createToolReply } from './tool-reply.js';

/** Stops a document that could change the account. A document may hold several operations, so each one is checked. */
function refuseGraphqlChanges(graphqlDocument: string): void {
  const { definitions } = parse(graphqlDocument);

  for (const definition of definitions) {
    if (
      definition.kind == Kind.OPERATION_DEFINITION &&
      definition.operation != 'query'
    ) {
      throw new Error(
        `This tool only reads, so it refuses a ${definition.operation}. Use the tool named after the action instead, such as ebay_publish_checked_listing.`,
      );
    }
  }
}

export function registerGraphqlTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/develop/guides/sell/ebay-apis-mcp-server-agentic-ai-assistant */
  server.registerTool(
    'ebay_search_graphql_schema',
    {
      description:
        "Searches eBay's GraphQL schema in plain language and returns the matching queries, inputs and types. Use it before ebay_run_graphql_query to get exact field names. Works with production keys only: the sandbox answers 404.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        prompt: string()
          .min(1)
          .describe(
            'What to look for, such as "GraphQL Query to get seller returns by status" or "GraphQL Object Type named Order".',
          ),
        operationType: choice(['Query', 'Mutation', 'Both', 'Schema'])
          .optional()
          .describe(
            'Query for calls that read, Mutation for calls that change something, Both for either, Schema to explore a type.',
          ),
      }),
    },
    async function searchGraphqlSchema({ prompt, operationType }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: '/developer/mcp/v1/gqlmcp/search',
        tokenKind: 'application',
        query: { prompt, operationType },
      });

      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/develop/guides/sell/using-ebay-graphql-apis */
  server.registerTool(
    'ebay_run_graphql_query',
    {
      description:
        'Runs one GraphQL query for the signed-in seller and returns eBay\'s data and errors. It only reads: a mutation is refused. Queries: sellerListings, sellerListingSearch, sellerNegotiationHistory (offers), orders, ordersByIds, orderLineItemsByIds, itemCommitments and itemCommitmentsByIds (unpaid sales), sellerOrderReturns, orderReturn, sellerReturnPreference, sellerOrderInquiries, orderInquiry (missing parcels), sellerContractCancellations, contractCancellation, purchaseQuotes, purchaseQuotesByIds and purchaseQuoteLineItemsByIds (combined invoices), listingPreviewsCreationTaskById, videosByIds, user, userWatchList, userCustomLists, userSavedSearches, userSavedSellers, buyerNegotiationHistory (offers you made), itemBiddingActivity, userBiddingActivity, applicationApiRateLimits, userApiRateLimits, bulkDataTransferThresholds. eBay names each wrong field, so fix it and try again. "Insufficient permissions" means the sign-in lacks that API\'s scope.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        query: string()
          .min(1)
          .describe(
            'The GraphQL document, such as query { sellerListingSearch { activeListings(searchInput: {pagination: {maxPageSize: 10}}) { ... on SellerListings { listings { listingId } pagination { totalElements } } } } }',
          ),
        variables: record(string(), unknown())
          .optional()
          .describe('Values for the variables the query declares.'),
      }),
    },
    async function runGraphqlQuery({ query, variables }) {
      refuseGraphqlChanges(query);

      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: GRAPHQL_PATH,
        tokenKind: 'user',
        host: 'graphqlapi',
        document: { query, variables },
      });

      return createToolReply(ebayReply);
    },
  );
}
