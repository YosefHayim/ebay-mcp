/** The AI chooses a tool by its text and its marks alone, so both must tell the truth. */
import { array, boolean, object, record, string } from 'zod';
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
        inputSchema: object({
          properties: record(
            string(),
            object({ description: string().default('') }),
          ).default({}),
        }),
      }),
    ),
  }),
});

/** Openings from eBay's web documentation. They fill the chat and tell the AI nothing. */
const EMPTY_OPENINGS = [
  'This method',
  'This call',
  'This path parameter',
  'This query parameter',
  'The value passed in',
];

/** Left behind when a text is cut from a longer one. */
const LEFTOVERS_OF_A_LONGER_TEXT = [
  'discussed below',
  'the following is the list',
  'path parameter',
  'query parameter',
];

async function listEveryTool() {
  const { sendMcpRequest } = await connectToEbayServer(EVERY_TOOL);
  const reply = await sendMcpRequest('tools/list', {});

  return toolListReply.parse(reply).result.tools;
}

/** The text of every tool and of every field, each with the place it is from. */
async function listTextsOfAllTools() {
  const tools = await listEveryTool();
  const texts: { place: string; text: string }[] = [];

  for (const tool of tools) {
    texts.push({ place: tool.name, text: tool.description });

    const toolFields = Object.entries(tool.inputSchema.properties);

    for (const [fieldName, field] of toolFields) {
      texts.push({
        place: `${tool.name}: ${fieldName}`,
        text: field.description,
      });
    }
  }

  return texts;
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

describe("texts of tools that spend the buyer's money", () => {
  it.each([
    'ebay_place_order',
    'ebay_place_proxy_bid',
  ])('%s runs only when the user asked for it', async function needsTheUser(toolName) {
    const toolText = await findToolText(toolName);

    expect(toolText).toContain('only when the user asked for it');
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

  it('start with what the tool does or what the field needs', async () => {
    const textsOfAllTools = await listTextsOfAllTools();

    const textsWithEmptyOpening = textsOfAllTools.filter(
      function hasEmptyOpening({ text }) {
        return EMPTY_OPENINGS.some(function opensText(emptyOpening) {
          return text.startsWith(emptyOpening);
        });
      },
    );

    expect(textsWithEmptyOpening).toEqual([]);
  });

  it("hold no leftovers of eBay's longer web texts", async () => {
    const textsOfAllTools = await listTextsOfAllTools();

    const textsWithLeftovers = textsOfAllTools.filter(function hasLeftover({
      text,
    }) {
      const lowerCaseText = text.toLowerCase();

      return (
        text.endsWith('…') ||
        LEFTOVERS_OF_A_LONGER_TEXT.some(function isInText(leftover) {
          return lowerCaseText.includes(leftover);
        })
      );
    });

    expect(textsWithLeftovers).toEqual([]);
  });

  it('name the category tree tool, not the eBay method behind it', async () => {
    const textsOfAllTools = await listTextsOfAllTools();

    const textsWithMethodName = textsOfAllTools.filter(
      function namesEbayMethod({ text }) {
        return text.includes('getDefaultCategoryTreeId');
      },
    );

    expect(textsWithMethodName).toEqual([]);
  });

  it('name only tools that exist', async () => {
    const tools = await listEveryTool();
    const textsOfAllTools = await listTextsOfAllTools();

    const toolNames = tools.map(function getName(tool) {
      return tool.name;
    });

    const textsNamingUnknownTool = textsOfAllTools.filter(
      function namesUnknownTool({ text }) {
        let textWithoutPunctuation = text;

        for (const punctuationMark of ['.', ',', ':', ';', '(', ')', '>']) {
          textWithoutPunctuation = textWithoutPunctuation.replaceAll(
            punctuationMark,
            ' ',
          );
        }

        const words = textWithoutPunctuation.split(' ');

        return words.some(function isUnknownTool(word) {
          return word.startsWith('ebay_') && !toolNames.includes(word);
        });
      },
    );

    expect(textsNamingUnknownTool).toEqual([]);
  });

  it.each([
    'filter',
    'sort',
    'dateRange',
  ])('explain the format of every %s field in more than a few words', async function explainsFormat(fieldName) {
    const textsOfAllTools = await listTextsOfAllTools();

    const shortTexts = textsOfAllTools.filter(function isTooShort({
      place,
      text,
    }) {
      return place.endsWith(`: ${fieldName}`) && text.length < 25;
    });

    expect(shortTexts).toEqual([]);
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
