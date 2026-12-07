<p align="center">
  <img src=".github/readme/ebay-mcp-hero.png" alt="eBay MCP server: connect Claude, Cursor and other AI assistants to the eBay APIs" width="820" />
</p>

<p align="center">
  <strong>A local MCP server with 360 tools for the eBay Sell, Commerce and Developer APIs. It runs on your machine with your own keys.</strong>
</p>

<p align="center"><sub>Unofficial open-source project. Not affiliated with, authorized or endorsed by eBay Inc.</sub></p>

<p align="center">
  <a href="https://www.npmjs.com/package/ebay-mcp"><img src="https://img.shields.io/npm/v/ebay-mcp?logo=npm&color=cb3837" alt="npm version" /></a>
  <a href="https://www.npmjs.com/package/ebay-mcp"><img src="https://img.shields.io/npm/dm/ebay-mcp?logo=npm&color=cb3837" alt="npm downloads per month" /></a>
  <a href="https://github.com/YosefHayim/ebay-mcp/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/YosefHayim/ebay-mcp/ci.yml?branch=main&logo=github&label=CI" alt="CI status" /></a>
  <a href="https://www.npmjs.com/package/ebay-mcp"><img src="https://img.shields.io/npm/l/ebay-mcp?color=blue" alt="MIT license" /></a>
  <img src="https://img.shields.io/badge/tools-360-8957e5?logo=ebay&logoColor=white" alt="360 eBay API tools" />
</p>

## Why

Your AI assistant **calls eBay for you, one tool per eBay call**. Ask "what are my active listings?" or "what are my rate limits?" and it picks the right tool, fills the fields, and reads the reply. It works with Claude Desktop, Claude Code, Cursor, and any other [MCP](https://modelcontextprotocol.io) client.

It runs over stdio on your computer. There is no cloud relay, and your keys stay in your settings.

[Watch the demo](.github/readme/video-tutorial.mp4): Claude reads a sandbox seller account through the server.

## Quick start

You need [Node.js](https://nodejs.org/) 24 or newer and a free [eBay developer account](https://developer.ebay.com/).

### 1. Copy your app keys

In the [Developer Portal](https://developer.ebay.com/my/keys), copy the **App ID (Client ID)** and **Cert ID (Client Secret)**. Start with the sandbox keys.

![Step 1: copy the Client ID and Client Secret from the eBay Developer Portal](.github/readme/setup-step-1-copy-client-id-and-secret.png)

### 2. Copy your RuName

Open **User Tokens**, then **Get a Token from eBay via Your Application**. Copy the **RuName (eBay Redirect URL name)**. Sign-in needs it.

![Step 2: copy the RuName from the eBay sign-in settings](.github/readme/setup-step-2-copy-redirect-url.png)

### 3. Sign in as a seller

Make a `.env` file in an empty folder:

```sh
EBAY_CLIENT_ID=your-client-id
EBAY_CLIENT_SECRET=your-client-secret
EBAY_ENVIRONMENT=sandbox
EBAY_RU_NAME=your-ru-name
```

Then run this in the same folder:

```sh
npx -y ebay-mcp login
```

It opens eBay's sign-in page. Sign in and accept. eBay sends the browser to a new address. Paste that whole address into the terminal. The refresh token is saved to `.env`, and the server renews access tokens from it on its own.

![Step 3: sign in to the eBay sandbox](.github/readme/setup-step-3-run-setup-and-oauth-login.png)

Check that everything works. It never prints a secret.

```sh
npx -y ebay-mcp check
```

### 4. Add it to your MCP client

Claude Code, from the folder with `.env`:

```sh
claude mcp add ebay -- npx -y ebay-mcp
```

Any other client takes this JSON. Copy the values from `.env`:

```json
{
  "mcpServers": {
    "ebay": {
      "command": "npx",
      "args": ["-y", "ebay-mcp"],
      "env": {
        "EBAY_CLIENT_ID": "your-client-id",
        "EBAY_CLIENT_SECRET": "your-client-secret",
        "EBAY_ENVIRONMENT": "sandbox",
        "EBAY_USER_REFRESH_TOKEN": "your-refresh-token"
      }
    }
  }
}
```

Settings come from the client's `env` block and from `.env` in the folder the server starts in. Values in `env` win.

Now ask: **"Check my eBay API rate limits."** That calls `ebay_get_rate_limits` and proves the server, the keys, and the client all work.

## Usage

### Tools

`ebay_ping` checks that the server is connected. The other 359 tools each make one eBay call, across 26 eBay APIs. Each API has its own file, `src/tools/<api>-tools.ts`, and every tool links to its eBay docs page.

- The tool name is `ebay_` plus the eBay method name, such as `ebay_get_inventory_item`. When two APIs share a method name, the API name is added: `ebay_account_get_return_policies` and `ebay_metadata_get_return_policies`.
- Path and query fields are camelCase arguments, such as `marketplaceId`. Their types follow the eBay spec, so most are strings, including `limit`.
- A call that sends a JSON document takes it as a named argument, such as `inventoryItem`.
- The server sets the marketplace and language headers from your settings. Tools do not take header arguments.

### Pick fewer tools

Some clients slow down or refuse with 360 tools. `EBAY_MCP_TOOLS` keeps only some families:

```sh
EBAY_MCP_TOOLS=sell-inventory,sell-account,sell-fulfillment
```

The family name is the tool file name without `-tools.ts`. A wrong name stops the server at startup.

### Read-only mode

`EBAY_READ_ONLY=true` keeps only tools that read. The server then cannot change your eBay account. Use it when you try production for the first time.

Every read tool is marked `readOnlyHint`. Every call that changes eBay is marked `destructiveHint`, so your client can ask before it runs one.

### Uploads and downloads

Upload tools take `filePath`. They read only files inside the absolute folders in `EBAY_MCP_MEDIA_DIRS`, split by `:` (`;` on Windows). They check the file type and size, and refuse a link that points outside those folders. Uploads are off without this setting.

Download tools save the file in `EBAY_DOWNLOAD_FOLDER` and return where it went. Downloads are off without this setting.

### Settings

| Setting | What it does |
| --- | --- |
| `EBAY_CLIENT_ID`, `EBAY_CLIENT_SECRET` | Your app keys. Required. |
| `EBAY_ENVIRONMENT` | `sandbox` (default) or `production`. |
| `EBAY_RU_NAME` | Your RuName. Only `login` needs it. |
| `EBAY_USER_REFRESH_TOKEN` | Saved by `login`. Seller calls need it. |
| `EBAY_MARKETPLACE_ID` | Marketplace header. Default `EBAY_US`. |
| `EBAY_CONTENT_LANGUAGE` | Language header. Default `en-US`. |
| `EBAY_MCP_TOOLS` | Tool families to keep. Default `all`. |
| `EBAY_READ_ONLY` | `true` keeps only read tools. Default `false`. |
| `EBAY_MCP_MEDIA_DIRS` | Folders upload tools may read from. |
| `EBAY_DOWNLOAD_FOLDER` | Folder download tools save to. |
| `EBAY_SIGNING_KEY_JWE`, `EBAY_SIGNING_PRIVATE_KEY` | Saved by `login`. Signs every call. |

[`.env.example`](.env.example) has every setting with a short note.

## How it works

Your app keys get an app token for public calls, such as rate limits. `login` gets a seller refresh token. The server trades it for a fresh access token when the old one runs out.

A call that gets `429 Too Many Requests` is sent again up to two more times, after the `Retry-After` wait when that wait is 10 seconds or less.

`login` also creates a signing key when `.env` has none. When both signing settings are set, every call carries an [eBay digital signature](https://developer.ebay.com/develop/guides/digital-signatures-for-apis). eBay requires it for some calls by EU and UK sellers.

## Status and scope

Active community project. It covers the eBay REST APIs only. The older Trading API is not part of this server. It runs over stdio only.

The sandbox is free to try. In production, a tool that changes eBay changes your real account. Turn on read-only mode until you trust the setup.

## Help

`ebay-mcp check` prints one line per part:

| Line | Meaning |
| --- | --- |
| `fail  app keys were refused` | The client id or secret is wrong, or belongs to the other environment. |
| `fail  seller sign-in was refused` | The refresh token expired or was revoked. Run `ebay-mcp login` again. |
| `skip  no seller sign-in yet` | Run `ebay-mcp login`. Seller calls fail until you do. |
| `skip  no signing key` | Only EU and UK sellers need one. |
| `skip  EBAY_DOWNLOAD_FOLDER is not set` | Download tools are off. |

A missing `EBAY_CLIENT_ID` or `EBAY_CLIENT_SECRET` stops the server at startup with the setting's name.

## Development

From the repo root, with [Node.js](https://nodejs.org/) 24 and [pnpm](https://pnpm.io/):

```sh
pnpm install
pnpm dev
pnpm check
```

`pnpm check` lints, typechecks, tests, then builds.

## License

MIT.
