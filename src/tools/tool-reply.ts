import type { CallToolResult } from '@modelcontextprotocol/server';

/** What an AI gets back from a download: where the file was saved. */
export function createSavedFileReply(savedFilePath: string): CallToolResult {
  return { content: [{ type: 'text', text: savedFilePath }] };
}

/** What an AI gets back from a tool: eBay's reply as readable JSON. */
export function createToolReply(ebayReply: unknown): CallToolResult {
  return {
    content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
  };
}
