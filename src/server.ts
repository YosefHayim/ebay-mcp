import { McpServer } from '@modelcontextprotocol/server';
import { object } from 'zod';

import type { EbayClient } from './ebay/ebay-client.js';
import { registerListItemFromPhotoPrompt } from './prompts/list-item-from-photo.js';
import type { ToolFamily } from './tools/tool-families.js';

export interface ToolSelection {
  toolFamilies: ToolFamily[];
  /** True to keep only tools marked readOnlyHint. */
  isReadOnly: boolean;
}

/** Makes every later registerTool call drop tools not marked readOnlyHint. */
function keepOnlyReadTools(server: McpServer): void {
  // The SDK has no public way to list registered tools, so the filter wraps registerTool.
  // ESLint flags each mention of registerTool because one of its two overloads is deprecated;
  // the tool files use only the supported overload.
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  const registerAnyTool = server.registerTool.bind(server);

  // eslint-disable-next-line @typescript-eslint/no-deprecated
  server.registerTool = function registerReadTool(
    toolName: string,
    toolSettings: Parameters<McpServer['registerTool']>[1],
    toolCall: Parameters<McpServer['registerTool']>[2],
  ) {
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    const registeredTool = registerAnyTool(toolName, toolSettings, toolCall);
    const isReadTool = toolSettings.annotations?.readOnlyHint == true;

    if (!isReadTool) {
      registeredTool.remove();
    }

    return registeredTool;
  };
}

export function createEbayMcpServer(
  client: EbayClient,
  toolSelection: ToolSelection,
): McpServer {
  const server = new McpServer({ name: 'ebay', version: '4.2.0' });

  if (toolSelection.isReadOnly) {
    keepOnlyReadTools(server);
  }

  server.registerTool(
    'ebay_ping',
    {
      description: 'Check that the server is connected.',
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    function ping() {
      return { content: [{ type: 'text', text: 'ebay-mcp' }] };
    },
  );

  for (const toolFamily of toolSelection.toolFamilies) {
    toolFamily.registerTools(server, client);
  }

  const hasListingTools = toolSelection.toolFamilies.some(
    function isListingFamily(toolFamily) {
      return toolFamily.familyName == 'sell-listing';
    },
  );

  if (hasListingTools && !toolSelection.isReadOnly) {
    registerListItemFromPhotoPrompt(server);
  }

  return server;
}
