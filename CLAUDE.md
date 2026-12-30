@~/.claude/engineering-principles.md

# ebay-mcp

A local MCP server for the eBay REST and Trading APIs.

## Need this? Use that

| Need | Use |
|---|---|
| The campaign ID field of a marketing tool | `campaignIdField` in `src/tools/sell/marketing` |
| The local file to upload | `uploadFilePathField` in `src/tools/upload-file-path-field.ts` |
| Search fields of post-order tools | the shared fields in `src/tools/post-order` |
| An XML element sent only when a value is given | `createElementWhenGiven` in `src/tools/trading/element-when-given.ts` |
| The text that explains a Trading `Item` | `TRADING_ITEM_FORMAT` in `src/tools/trading/item-format.ts` |
| A reply with the path of a downloaded file | `createSavedFileReply` in `src/tools/tool-reply.ts` |
| A connected server and test sign-in values | `connectToEbayServer` and `credentials` in `src/testing/mcp-connection.ts` |
| The tools a connected server lists | `listTools(connection)` in `src/testing/mcp-connection.ts` |

## How to write a tool text

- Start with what the tool does.
- Name only real `ebay_` tools.
- Say when it costs money or can't be undone.
- Never shorten a text automatically.

## Gate

Run `pnpm check` before the work is done.
