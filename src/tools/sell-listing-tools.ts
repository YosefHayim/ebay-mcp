import { randomUUID } from 'node:crypto';

import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';

import type { EbayClient } from '../ebay/ebay-client.js';

const FEES_AND_WARNINGS = `
      listingFees { listingFeeType feeAmount { value currency } promotionalDiscount { value currency } }
      warnings { warningCode warningMessage }`;

const CREATE_LISTING_MUTATION = `
mutation CreateListing($input: CreateListingInput!) {
  createListing(input: $input) {
    __typename
    ... on CreateListingSuccess {
      listing { listingId sku marketplace }
      ${FEES_AND_WARNINGS}
    }
    ... on CreateListingValidationSuccess {
      listing { listingId sku marketplace }
      ${FEES_AND_WARNINGS}
    }
    ... on CreateListingValidationError {
      errorCode
      errorMessage
      violations { violationCode violationDescription inputPath additionalInformation { name value } }
      warnings { warningCode warningMessage }
    }
  }
}`;

const LISTING_RULES =
  'eBay CreateListingInput, without idempotencyKey and options, which the server sets. Example: {"marketplace": "EBAY_US", "product": {"title": "...", "description": "...", "imageUrls": ["https://..."], "categories": {"primaryCategoryId": "31387"}, "itemCondition": {"conditionId": "3000"}, "aspects": [{"name": "Brand", "values": ["Seiko"]}]}, "listingTerms": {"listingFormat": "FIXED_PRICE", "lifecycleTerms": {"listingDurationInDays": "GTC"}, "itemLocation": {"country": "US", "postalCode": "19406"}, "mappingReferenceId": "...", "paymentTerms": {"businessPolicyId": "..."}, "returnTerms": {"businessPolicyId": "..."}, "fulfillmentTerms": {"shippingTerms": {"businessPolicy": {"businessPolicyId": "..."}}}}, "listingItems": {"items": [{"itemTerms": {"availability": {"quantityAvailable": 1}, "pricingTerms": {"fixedPrice": "49.99"}}}]}}. mappingReferenceId comes from ebay_get_listing_previews; leave it out when there is none.';

const createListingAnswerShape = looseObject({ __typename: string() });

interface AcceptedCheck {
  publishKey: string;
  listing: Record<string, unknown>;
}

/** eBay wants 32 hexadecimal characters, which is a UUID without its dashes. */
function createIdempotencyKey(): string {
  return randomUUID().replaceAll('-', '');
}

export function registerSellListingTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** Only the newest check counts, so an earlier version the seller has changed cannot go live. */
  let latestAcceptedCheck: AcceptedCheck | null = null;

  /** @see https://developer.ebay.com/develop/guides/sell/listing-management#validate-request-before-executing */
  server.registerTool(
    'ebay_check_new_listing',
    {
      description:
        'Asks eBay to check a new listing and its fees without listing it. When eBay accepts it, the reply has a publishKey for ebay_publish_checked_listing. Each check cancels the publishKey before it, so publish one item before checking the next. When eBay refuses it, the reply lists the violations to fix.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        listing: looseObject({}).describe(LISTING_RULES),
      }),
    },
    async function checkNewListing({ listing }) {
      latestAcceptedCheck = null;

      const { answer, errors } = await client.sendGraphqlCall({
        operationName: 'createListing',
        query: CREATE_LISTING_MUTATION,
        input: {
          ...listing,
          idempotencyKey: createIdempotencyKey(),
          options: { operationMode: 'VALIDATE' },
        },
      });
      const { __typename: outcome } = createListingAnswerShape.parse(answer);

      if (outcome != 'CreateListingValidationSuccess') {
        const refusedCheck = { answer, errors };

        return {
          content: [
            { type: 'text', text: JSON.stringify(refusedCheck, null, 2) },
          ],
        };
      }

      const publishKey = createIdempotencyKey();
      latestAcceptedCheck = { publishKey, listing };

      const checkSummary = {
        publishKey,
        nextStep:
          'Nothing is live yet. Show the seller the title, price, condition, details and fees. Publish only after the seller says yes.',
        answer,
        errors,
      };

      return {
        content: [
          { type: 'text', text: JSON.stringify(checkSummary, null, 2) },
        ],
      };
    },
  );

  /** @see https://developer.ebay.com/develop/api/sell/listing#sell-listing-mutation-createlisting */
  server.registerTool(
    'ebay_publish_checked_listing',
    {
      description:
        'Puts a listing live on eBay, exactly as ebay_check_new_listing checked it. Call it only after the seller has seen the listing and said yes. If a call fails or times out, call it again with the same publishKey before checking anything else: eBay uses the key to avoid listing the item twice.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        publishKey: string()
          .min(1)
          .describe('The publishKey from ebay_check_new_listing.'),
      }),
    },
    async function publishCheckedListing({ publishKey }) {
      if (latestAcceptedCheck?.publishKey != publishKey) {
        throw new Error(
          'This publishKey is not from the latest accepted check. If an earlier publish failed or timed out, first make sure on eBay that the item is not already listed. Then run ebay_check_new_listing again and show the seller the result.',
        );
      }

      const ebayReply = await client.sendGraphqlCall({
        operationName: 'createListing',
        query: CREATE_LISTING_MUTATION,
        input: {
          ...latestAcceptedCheck.listing,
          idempotencyKey: publishKey,
          options: { operationMode: 'EXECUTE' },
        },
      });

      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}
