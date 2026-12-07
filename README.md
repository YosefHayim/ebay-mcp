# ebay-mcp

A local [MCP](https://modelcontextprotocol.io) server that calls the eBay Sell and Developer APIs with your own keys. It runs on your machine over stdio. There is no cloud relay.

Unofficial open-source project. Not affiliated with, authorized, or endorsed by eBay Inc.

## Setup

Node.js 24 or newer.

```bash
npm install -g ebay-mcp
```

Add this to your MCP client:

```json
{
  "mcpServers": {
    "ebay": {
      "command": "npx",
      "args": ["-y", "ebay-mcp"],
      "env": {
        "EBAY_CLIENT_ID": "your_client_id",
        "EBAY_CLIENT_SECRET": "your_client_secret",
        "EBAY_ENVIRONMENT": "sandbox",
        "EBAY_USER_REFRESH_TOKEN": "your_refresh_token"
      }
    }
  }
}
```

Create keys in the [eBay Developer Portal](https://developer.ebay.com/my/keys). `EBAY_ENVIRONMENT` is `sandbox` or `production`. Application rate limits need only the client id and secret.

Settings come from the client's `env` block and from a `.env` file in the folder the server starts in. Values in `env` win. See [`.env.example`](.env.example) for every variable.

## Sign in

Seller calls, such as inventory, need you to sign in to eBay once. Put `EBAY_CLIENT_ID`, `EBAY_CLIENT_SECRET`, `EBAY_ENVIRONMENT` and `EBAY_RU_NAME` in `.env`, then run this in the same folder:

```bash
ebay-mcp login
```

It opens eBay's sign-in page. After you accept, paste the address the browser lands on. The refresh token is saved to `.env`, and the server renews access tokens from it on its own. Login also creates a signing key when `.env` has none.

Run the server from that folder, or copy `EBAY_USER_REFRESH_TOKEN` into the client's `env` block.

```bash
ebay-mcp check
```

`check` tests the app keys and the seller sign-in, and says whether signing and downloads are set. It never prints a secret.

## Tools

`ebay_ping` checks that the server is connected.

The other 359 tools each make one eBay API call, across 26 eBay APIs. Each API has its own file, `src/<api>-tools.ts`, and every tool links to its eBay docs page.

- The tool name is `ebay_` plus the eBay method name in snake case, such as `ebay_get_inventory_item`. When two APIs share a method name, the API name is added: `ebay_account_get_return_policies` and `ebay_metadata_get_return_policies`.
- Path and query fields are camelCase arguments, such as `marketplaceId`. Their types follow the eBay spec, so most of them are strings, including `limit`.
- A call that sends a JSON document takes it as a named argument, such as `inventoryItem`.
- The server sets the marketplace and language headers from your settings, so tools do not take header arguments.
- Read tools are marked `readOnlyHint`. Calls that change eBay are marked `destructiveHint`, so MCP clients can ask before they run.
- Upload tools take `filePath`, a path to a local file.
- Download tools save the file in `EBAY_DOWNLOAD_FOLDER` and return where it went. They fail when that setting is missing.
- Upload tools read only files inside the absolute folders in `EBAY_MCP_MEDIA_DIRS` (split by `:`, or `;` on Windows). They check the file type and size, and refuse links that point outside those folders.
- `EBAY_MCP_TOOLS` limits the tools to some families, such as `sell-inventory,sell-account`. The family name is the tool file name without `-tools.ts`.
- `EBAY_READ_ONLY=true` keeps only tools marked read-only, so the server cannot change your account.
- A call that gets 429 Too Many Requests is sent again up to two more times, after the `Retry-After` wait when it is 10 seconds or less.
- When `EBAY_SIGNING_KEY_JWE` and `EBAY_SIGNING_PRIVATE_KEY` are set, every call carries an [eBay digital signature](https://developer.ebay.com/develop/guides/digital-signatures-for-apis).

Ask the assistant to check your eBay API rate limits. That calls `ebay_get_rate_limits` and proves the server, the keys, and the client.

## Develop

```bash
pnpm install
pnpm dev
pnpm test
pnpm check
```
