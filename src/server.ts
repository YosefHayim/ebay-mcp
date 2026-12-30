import { readFileSync } from 'node:fs';

import { McpServer } from '@modelcontextprotocol/server';
import { object, string } from 'zod';

import type { EbayClient } from './ebay/client.js';
import {
  PHOTO_COMMAND_FAMILY_NAMES,
  registerListItemFromPhotoPrompt,
} from './prompts/list-item-from-photo.js';
import type { ToolFamily } from './tools/tool-families.js';

// package.json sits one folder above this file, both in src and in the published build folder.
const packageJsonText = readFileSync(
  new URL('../package.json', import.meta.url),
  'utf8',
);
const packageJsonContent: unknown = JSON.parse(packageJsonText);
const { version: packageVersion } = object({ version: string() }).parse(
  packageJsonContent,
);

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

    if (toolSettings.annotations?.readOnlyHint != true) {
      registeredTool.remove();
    }

    return registeredTool;
  };
}

export function createEbayMcpServer(
  client: EbayClient,
  toolSelection: ToolSelection,
): McpServer {
  const server = new McpServer({ name: 'ebay', version: packageVersion });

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

  const loadedFamilyNames = toolSelection.toolFamilies.map(
    function pickFamilyName(toolFamily) {
      return toolFamily.familyName;
    },
  );
  const hasPhotoCommandTools = PHOTO_COMMAND_FAMILY_NAMES.every(
    function isLoaded(familyName) {
      return loadedFamilyNames.includes(familyName);
    },
  );

  if (hasPhotoCommandTools && !toolSelection.isReadOnly) {
    registerListItemFromPhotoPrompt(server);
  }

  return server;
}
