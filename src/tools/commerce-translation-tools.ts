import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object } from 'zod';

import type { EbayClient } from '../ebay/ebay-client.js';

const TRANSLATION_API_PATH = '/commerce/translation/v1_beta';

export function registerCommerceTranslationTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/commerce/translation/resources/language/methods/translate */
  server.registerTool(
    'ebay_translate',
    {
      description:
        'This method translates listing title and listing description text from one language into another.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        translateRequest: looseObject({}).describe('eBay TranslateRequest.'),
      }),
    },
    async function translate({ translateRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${TRANSLATION_API_PATH}/translate`,
        tokenKind: 'application',
        document: translateRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}
