/** The AI chooses a tool by its text and its marks alone, so both must tell the truth. */
import { array, boolean, object, string } from 'zod';
import { describe, expect, it } from 'vitest';

import { connectToEbayServer, EVERY_TOOL } from './testing/mcp-connection.js';

const toolListReply = object({
  result: object({
    tools: array(
      object({
        name: string(),
        description: string(),
        annotations: object({
          readOnlyHint: boolean(),
          destructiveHint: boolean().optional(),
        }),
      }),
    ),
  }),
});

async function listEveryTool() {
  const { sendMcpRequest } = await connectToEbayServer(EVERY_TOOL);
  const reply = await sendMcpRequest('tools/list', {});

  return toolListReply.parse(reply).result.tools;
}

async function findToolText(toolName: string) {
  const tools = await listEveryTool();

  const namedTool = tools.find(function hasToolName(tool) {
    return tool.name == toolName;
  });

  return namedTool?.description;
}

describe('texts of tools that change a live account', () => {
  it.each([
    ['ebay_delete_offer', 'ends the listing'],
    ['ebay_issue_refund', 'Refunds the buyer'],
    ['ebay_create_shipping_fulfillment', 'as shipped'],
    ['ebay_bulk_delete_ads_by_inventory_reference', 'Removes ads'],
    ['ebay_bulk_delete_ads_by_listing_id', 'Removes ads'],
    ['ebay_delete_ads_by_inventory_reference', 'Removes the ads'],
    ['ebay_activate_promotion', 'not a discount for buyers'],
  ])('%s says that it %s', async function saysWhatItDoes(toolName, effect) {
    const toolText = await findToolText(toolName);

    expect(toolText).toContain(effect);
  });
});

describe('texts of all tools', () => {
  it('are whole sentences, not cut in the middle', async () => {
    const tools = await listEveryTool();

    const toolsWithCutText = tools.filter(function isCut(tool) {
      const firstCharacter = tool.description.charAt(0);
      const startsWithCapital =
        firstCharacter != firstCharacter.toLowerCase() &&
        firstCharacter == firstCharacter.toUpperCase();

      return !startsWithCapital || tool.description.endsWith('…');
    });

    expect(toolsWithCutText).toEqual([]);
  });
});

describe('marks of tools that only read', () => {
  it.each([
    'ebay_translate',
    'ebay_bulk_get_inventory_item',
    'ebay_get_listing_fees',
    'ebay_suggest_bids',
    'ebay_suggest_keywords',
    'ebay_suggest_max_cpc',
    'ebay_get_compatibilities_by_specification',
    'ebay_get_compatibility_property_names',
    'ebay_metadata_get_compatibility_property_values',
    'ebay_get_multi_compatibility_property_values',
    'ebay_get_product_compatibilities',
  ])('%s is offered in read-only mode', async function isOffered(toolName) {
    const { sendMcpRequest } = await connectToEbayServer({
      ...EVERY_TOOL,
      isReadOnly: true,
    });

    const reply = await sendMcpRequest('tools/list', {});

    const readOnlyToolNames = toolListReply
      .parse(reply)
      .result.tools.map(function getName(tool) {
        return tool.name;
      });

    expect(readOnlyToolNames).toContain(toolName);
  });
});
