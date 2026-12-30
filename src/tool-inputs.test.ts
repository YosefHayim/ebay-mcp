import { beforeAll, describe, expect, it } from 'vitest';
import {
  array,
  type infer as Infer,
  looseObject,
  number,
  object,
  record,
  string,
  unknown,
} from 'zod';

import { connectToEbayServer, EVERY_TOOL } from './testing/mcp-connection.js';

const PAGING_FIELDS = ['limit', 'offset', 'maxResults'];

const toolListReply = object({
  result: object({
    tools: array(
      object({
        name: string(),
        inputSchema: object({
          properties: record(
            string(),
            looseObject({
              type: string().optional(),
              description: string().default(''),
              minLength: number().optional(),
              maximum: number().optional(),
              enum: array(unknown()).optional(),
              anyOf: array(unknown()).optional(),
            }),
          ),
          required: array(string()).default([]),
        }),
      }),
    ),
  }),
});

type ListedTool = Infer<typeof toolListReply>['result']['tools'][number];

let tools: ListedTool[] = [];

beforeAll(async function listEveryTool() {
  const connection = await connectToEbayServer(EVERY_TOOL);
  const reply = await connection.sendMcpRequest('tools/list', {});
  tools = toolListReply.parse(reply).result.tools;
});

function findTool(toolName: string) {
  const tool = tools.find(function hasName(listed) {
    return listed.name == toolName;
  });

  if (tool == null) {
    throw new Error(`No tool named ${toolName}`);
  }

  return tool;
}

/** eBay answers these without any details, or says when they are needed. */
const TOOLS_WITH_OPTIONAL_DETAILS = [
  'ebay_create_return_request',
  'ebay_delete_store_category',
  'ebay_find_listing_recommendations',
  'ebay_suggest_keywords',
];

describe('tool inputs', function describeToolInputs() {
  it('require the details of a request, except where eBay answers without them', function checkDetails() {
    const toolsWithOptionalDetails: string[] = [];

    for (const tool of tools) {
      const fields = Object.entries(tool.inputSchema.properties);

      const hasOptionalDetails = fields.some(function isOptionalRequest([
        fieldName,
        field,
      ]) {
        // Such as "eBay IssueRefundRequest. Required: ...".
        const [company, typeName = ''] = field.description.split(' ');

        return (
          company == 'eBay' &&
          typeName.includes('Request') &&
          !tool.inputSchema.required.includes(fieldName)
        );
      });

      if (hasOptionalDetails) {
        toolsWithOptionalDetails.push(tool.name);
      }
    }

    expect(toolsWithOptionalDetails.sort()).toEqual(
      TOOLS_WITH_OPTIONAL_DETAILS,
    );
  });

  it('refuses an empty text in every required text field', function checkTexts() {
    const emptyAllowed: string[] = [];

    for (const tool of tools) {
      for (const fieldName of tool.inputSchema.required) {
        const field = tool.inputSchema.properties[fieldName];
        const isFreeText = field?.type == 'string' && field.enum == null;

        if (isFreeText && !field.minLength) {
          emptyAllowed.push(`${tool.name}.${fieldName}`);
        }
      }
    }

    expect(emptyAllowed).toEqual([]);
  });

  it('takes every paging field as a whole number', function checkPaging() {
    const otherTypes: string[] = [];

    for (const tool of tools) {
      for (const fieldName of PAGING_FIELDS) {
        const field = tool.inputSchema.properties[fieldName];

        if (field != null && field.type != 'integer') {
          otherTypes.push(`${tool.name}.${fieldName}`);
        }
      }
    }

    expect(otherTypes).toEqual([]);
  });

  it.each([
    ['ebay_get_orders', 'limit', 200],
    ['ebay_get_conversations', 'limit', 50],
    ['ebay_get_transactions', 'limit', 1000],
    ['ebay_get_tasks', 'limit', 500],
    ['ebay_get_order_earnings', 'offset', 10_000],
    ['ebay_search', 'limit', 200],
    ['ebay_get_inventory_items', 'limit', 200],
  ])("holds %s %s to eBay's maximum", function checkMaximum(...rule) {
    const [toolName, fieldName, maximum] = rule;
    const tool = findTool(toolName);

    expect(tool.inputSchema.properties[fieldName]?.maximum).toBe(maximum);
  });

  it.each([
    ['ebay_issue_refund', 'issueRefundRequest'],
    ['ebay_contest_payment_dispute', null],
    ['ebay_create_shipping_fulfillment', null],
  ])('needs the request body of %s', function checkBody(toolName, bodyName) {
    const tool = findTool(toolName);
    const bodyNames = Object.keys(tool.inputSchema.properties).filter(
      function isBody(fieldName) {
        return tool.inputSchema.properties[fieldName]?.type == 'object';
      },
    );
    const neededBodyName = bodyName ?? bodyNames[0];

    expect(tool.inputSchema.required).toContain(neededBodyName);
  });

  it.each([
    ['ebay_search_by_image', 'sort'],
    ['ebay_catalog_search', 'offset'],
    ['ebay_account_get_subscription', 'limit'],
    ['ebay_account_get_subscription', 'continuationToken'],
    ['ebay_get_listing_set', 'q'],
  ])('has no field that does nothing: %s %s', function checkGone(...rule) {
    const [toolName, fieldName] = rule;
    const tool = findTool(toolName);

    expect(tool.inputSchema.properties).not.toHaveProperty(fieldName);
  });
});
