# ebay-mcp guide

Everything about setting up and using ebay-mcp. New here? Start with the [README](../README.md).

## Quick start

You need [Node.js](https://nodejs.org/) 24 or newer and a free [eBay developer account](https://developer.ebay.com/).

### 1. Copy your app keys

In the [Developer Portal](https://developer.ebay.com/my/keys), copy the **App ID (Client ID)** and **Cert ID (Client Secret)**. Start with the sandbox keys.

### 2. Copy your RuName

Open **User Tokens**, then **Get a Token from eBay via Your Application**. Copy the **RuName (eBay Redirect URL name)**. Sign-in needs it.

### 3. Sign in as a seller

Make the settings file `~/.ebay-mcp/.env` (on Windows, `%USERPROFILE%\.ebay-mcp\.env`):

```sh
EBAY_CLIENT_ID=your-client-id
EBAY_CLIENT_SECRET=your-client-secret
EBAY_ENVIRONMENT=sandbox
EBAY_RU_NAME=your-ru-name
```

Then run:

```sh
npx -y ebay-mcp login
```

It opens eBay's sign-in page. Sign in and accept. eBay sends the browser to a new address. Paste that whole address into the terminal. The refresh token is saved to `~/.ebay-mcp/.env`, and the server renews access tokens from it on its own.

Check that everything works. It never prints a secret.

```sh
npx -y ebay-mcp check
```

### 4. Add it to your MCP client

Claude Code:

```sh
claude mcp add ebay -- npx -y ebay-mcp
```

Any other client takes this JSON. The server reads `~/.ebay-mcp/.env` on its own, so the `env` block is needed only when you keep the keys in the client instead:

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

Settings come from the client's `env` block and from `~/.ebay-mcp/.env`. Values in `env` win. To use another file, set `EBAY_MCP_SETTINGS_FILE` to its full path. A `.env` in the folder the server starts in is not read, because any folder could plant one; the server says so on stderr.

Now ask: **"Check my eBay API rate limits."** That calls `ebay_get_rate_limits` and proves the server, the keys, and the client all work.

## Sell an item from a photo

Take a picture, run one command, and get a listing that eBay has already checked:

```
/mcp__ebay__list_item_from_photo /Users/me/Pictures/watch.jpg
```

That is the Claude Code name. Other clients show the `list_item_from_photo` prompt in their own menu.

```
photo → eBay suggests title, category and details → you add price and condition
      → eBay checks the listing and its fees → you say yes → live on eBay
```

- **Nothing goes live from a check.** `ebay_check_new_listing` runs eBay's validation only. `ebay_publish_checked_listing` takes no listing, only the key of the latest check eBay accepted, so what goes live is exactly what was checked. It is marked `destructiveHint`, so your client can ask before it runs.
- **Before you start:** set `EBAY_MCP_MEDIA_DIRS` to the folder that holds your photos. A photo pasted into the chat has no path, so save it there first.
- **Permission:** checking and publishing need the `sell.listing` scope. In the sandbox, run `login` again to get it. In production, `login` does not ask for it by default, because eBay refuses a sign-in that asks for a scope your app does not have. Set `EBAY_OAUTH_SCOPES` to every scope your app has on the Developer Portal, including `https://api.ebay.com/oauth/api_scope/sell.listing`, and run `login` again.
- **Suggestions are for the US marketplace only** and can take up to 10 minutes. Elsewhere, the assistant writes the listing from what you tell it. In the sandbox, the suggestions are made up.
- Read-only mode hides this command. If you pick tool families, the command shows only when all of its families are loaded, so keep `EBAY_MCP_TOOLS=commerce-media,sell-inventory-mapping,sell-listing,commerce-taxonomy,sell-metadata,sell-account,buy-browse`.

## Usage

### Tools

`ebay_ping` checks that the server is connected. The other 574 tools call eBay, most of them with one eBay call each, across eBay's REST, GraphQL, Trading, Post-Order and Merchandising APIs. 457 of them load by default; [some load only when you name them](#tools-that-load-only-when-you-name-them). Each API has its own file in `src/tools`, or its own folder when it is large, such as `src/tools/sell/marketing`, and every tool links to its eBay docs page.

- Most tool names are `ebay_` plus the eBay method name, such as `ebay_get_inventory_item`. When two APIs share a method name, the API name is added: `ebay_account_get_return_policies` and `ebay_metadata_get_return_policies`.
- Path and query fields are camelCase arguments, such as `marketplaceId`. Most are strings, as in eBay's spec. `limit`, `offset` and `maxResults` are whole numbers, up to eBay's maximum where eBay states one.
- A call that sends a JSON document takes it as a named argument, such as `inventoryItem`.
- The server sets the marketplace, language and buyer location headers from your settings. Tools do not take header arguments, except `range` on feed downloads.

### Trading API tools

The `trading` family has 11 tools for listings made the classic way, which most sellers still use: get your active listings, get one listing, get your seller list, get a listing's sales, get and answer Best Offers, and verify, create, revise, end and relist a listing.

- A listing is the Trading `Item` fields as JSON, such as `{"Title": "...", "StartPrice": {"#text": "9.99", "@_currencyID": "USD"}}`. An XML attribute is written with `@_` and the element text with `#text`.
- `format` is `FIXED_PRICE` (the default) or `AUCTION`. It picks the matching eBay call, such as `AddFixedPriceItem` or `AddItem`.
- Each tool returns eBay's reply as JSON. When eBay answers `Failure`, the tool returns eBay's error messages instead. When only a part of the call failed (`PartialFailure`), the tool returns the whole reply, with the errors in it.
- The marketplace setting picks the eBay site. Trading calls need the seller sign-in from `login`.
- **eBay switches off creating and revising this way on June 30, 2027.** Use `ebay_check_new_listing` and `ebay_publish_checked_listing` instead of `ebay_create_listing`, and `ebay_update_listing` instead of `ebay_revise_listing`. They need the `sell.listing` scope.
- The rest of the Trading API is in [the older APIs](#older-apis).

### GraphQL tools

eBay shows newer things, such as returns, offers and unpaid sales, only through GraphQL. Two tools in the `graphql` family cover all the reading:

- `ebay_search_graphql_schema` finds the right query and its fields in plain language. It works with production keys only.
- `ebay_run_graphql_query` runs a query. It only reads: anything that would change your account is refused before it reaches eBay.

Every change has its own tool, so your client can ask before it runs:

- **Listings** (`sell-listing`): update, relist and end a listing, change price and quantity for up to 4 items, and send a Second Chance Offer. `operationMode: VALIDATE` checks a change without making it, wherever eBay allows that. The older Trading tools stay for sign-ins without the `sell.listing` scope.
- **Offers** (`sell-offer`): accept, counter or decline a buyer's offer.
- **Returns** (`sell-return`): approve, decline, refund in full or in part, send a label or a message, or ask eBay to decide.
- **Automatic return rules** (`sell-return-rules`): add, change, reorder, switch off or delete the rules eBay uses to answer returns for you. A rule acts on its own from then on, and some rules refund the buyer.
- **Items that never arrived** (`sell-inquiry`): send tracking or a message, refund, or ask eBay to decide.
- **Cancellations** (`sell-cancellation`): approve or decline a buyer's request, or cancel an order, an unpaid sale or a combined invoice.
- **Payments and invoices** (`sell-order`, `sell-purchase-quote`): mark sales paid, tag orders and sales as handled, and send or change a combined invoice.
- **Private notes** (`commerce-user-note`): save or delete your own note on an item.
- **Watch list** (`buy-watch-list`): add items, remove items or empty the list.

A refund, a cancelled order and a sale marked as paid cannot be undone, so check each one before your client runs it. Classified ad leads (`sell-leads`) are read with the older REST API and are Limited Release.

Each GraphQL API needs its own permission in your sign-in, such as `sell.listing`, `sell.offer` or `sell.return.read`. `login` does not ask for the newer ones by default: `sell.return.preference` for return rules, `sell.order` and `sell.commitment` for tags, and `buy.watchlist` for the watch list. The tools that load only when named need `buy.commitment`, `buy.offer` or `buy.purchase.quote`. When eBay answers "Insufficient permissions", set `EBAY_OAUTH_SCOPES` to every scope your app has on the Developer Portal, including the missing one, and run `login` again.

### Buy tools

These tools look at what is for sale on eBay, from any seller. The ones that only read are on by default.

- **Buy Browse** (`buy-browse`, app keys only, no `login`): `ebay_search` searches active listings by keyword, category, GTIN or ePID. `filter` takes eBay's [field filters](https://developer.ebay.com/api-docs/buy/static/ref-buy-browse-filters.html), such as `price:[10..50],priceCurrency:USD,conditions:{NEW}`, and `offset` must be zero or a multiple of `limit`. `ebay_get_item` returns one listing by the `itemId` that search returns, such as `v1|110587051479|0`; `fieldgroups=COMPACT` gives a short reply. `ebay_get_item_by_legacy_id`, `ebay_get_items_by_item_group`, `ebay_search_by_image`, `ebay_check_compatibility` and `ebay_get_items` cover the rest.
- **Commerce Catalog** (`commerce-catalog`, needs `login`): `ebay_catalog_search` finds catalog products and their ePID, which `ebay_search` takes as `epid`. `ebay_get_product` returns one product.
- **Limited Release Buy APIs**: `buy-marketplace-insights` (`ebay_marketplace_insights_search`, sold items from the last 90 days), `buy-deal`, `buy-marketing`, `buy-feed` and `buy-feed-beta`, and `ebay_get_items`. eBay opens these only to apps it approves. Each uses its own app token, so when eBay refuses a scope, only that API's tools fail, with eBay's `invalid_scope` error.
- **Feed downloads** save the file in `EBAY_DOWNLOAD_FOLDER`. They take `range`, such as `bytes=0-10485759`, because eBay sends feed files in chunks of at most 100 MB (10 MB in the sandbox). This is the one header a tool takes.
- `EBAY_BUYER_LOCATION`, such as `country=US,zip=19406`, tells eBay where the buyer is, for shipping costs and price sorting. It is sent only on the Buy calls that take it.
- From 2.x: `ebay_find_active_items` is now `ebay_search`, and `ebay_get_item_details` is now `ebay_get_item`. They return eBay's reply as it is.
- Listing titles, descriptions and aspects are written by sellers, so treat them as untrusted text. Turn on `EBAY_READ_ONLY=true` when you only browse, so text in a listing cannot lead your assistant to change your account.

### Tools that load only when you name them

These families can spend money, return a secret, or belong to [eBay's older APIs](#older-apis), so they load only when `EBAY_MCP_TOOLS` names them, such as `EBAY_MCP_TOOLS=all,buy-offer`. Read-only mode still hides every call that changes something.

| Family | What it does |
| --- | --- |
| `buy-offer` | Bids in an auction |
| `buy-order` | Guest checkout sessions |
| `buy-order-v1` | Checkout for a signed-in buyer, up to placing the order |
| `buy-item-commitment` | Buys at the Buy It Now price, to pay later |
| `buy-make-offer` | Sends a seller a price offer |
| `buy-purchase-quote` | Asks a seller for one invoice for several purchases |
| `developer-signing-key` | Creates a signing key and returns its private part |
| `developer-client-registration` | Registers an app for a financial provider that has an eIDAS certificate, and returns its secret |
| `trading-bidding` | Bids, buys or makes an offer with the older Trading call |
| `trading-tokens` | Creates, checks and revokes older Auth'n'Auth tokens, and returns them |
| `trading-other-calls` | The rest of the Trading API |
| `post-order` | Returns, cancellations, inquiries and cases with the older Post-Order API |
| `merchandising` | Similar, related and most watched items with the older Merchandising API |

- `ebay_place_proxy_bid`, `ebay_place_offer`, `ebay_place_order` and `ebay_commit_to_purchase` are binding: the buyer must pay. So is `ebay_make_offer` once the seller accepts. They are marked `destructiveHint`, so your client can ask before they run. If your client does not ask, check each one yourself.
- A card given to `ebay_initiate_checkout_session` is part of the chat, so your AI app sees it and may keep it. Leave the card out if you don't want that.
- The `buy-order` calls create and change a guest checkout session. They take no payment; the buyer pays in eBay's Checkout with eBay widget.
- `login` already creates a signing key and saves it without showing it. Use `developer-signing-key` only when you need another one.
- The Buy families are Limited Release. `buy-order-v1` also needs the `buy.order` scope in your sign-in. Bidding also needs the `buy.offer.auction` scope in your sign-in. In the sandbox, `login` asks for it. In production it does not, because eBay refuses a sign-in that asks for a scope your app does not have. There, set `EBAY_OAUTH_SCOPES` to every scope your app has on the Developer Portal, including `https://api.ebay.com/oauth/api_scope/buy.offer.auction`, and run `login` again.

### Older APIs

eBay still runs three older APIs next to the newer ones. Turn them on together with one name:

```sh
EBAY_MCP_TOOLS=all,older-apis
```

- `older-apis` means `trading-other-calls`, `post-order` and `merchandising`. It leaves out `trading-bidding` and `trading-tokens`, which you name yourself.
- **Some of them move money**: refund a return or a missing item, approve or create a cancellation, buy a return label, and list items with fees. They are marked `destructiveHint`, and read-only mode hides them.
- Many of these tools have a newer one that does the same job. Their descriptions name it, so your assistant picks the newer one first.
- Trading and Post-Order need the seller sign-in from `login`. Merchandising needs only your app keys, and eBay runs it in production only.
- Nine Post-Order calls are left out because eBay switched them off in March 2026.

### Pick fewer tools

Some clients slow down or refuse with 458 tools. `EBAY_MCP_TOOLS` keeps only some families:

```sh
EBAY_MCP_TOOLS=sell-inventory,sell-account,sell-fulfillment
```

The family name is the API's path in `src/tools` with a hyphen, so `src/tools/sell/marketing` is `sell-marketing`. The `trading` family is `src/tools/trading/seller-listings.ts`. `all` means every family except [those that load only when you name them](#tools-that-load-only-when-you-name-them), and it can be combined with them: `EBAY_MCP_TOOLS=all,buy-offer`. A wrong name stops the server at startup.

### Read-only mode

`EBAY_READ_ONLY=true` keeps only tools that read. The server then cannot change your eBay account. Use it when you try production for the first time.

Every tool that only reads is marked `readOnlyHint`. Every call that changes your eBay account is marked `destructiveHint`, so your client can ask before it runs one. Three kinds of call have neither mark, and read-only mode hides them: downloads, which save a file on your computer, guest checkout calls that only prepare a purchase, and `ebay_start_listing_previews`, which lists nothing.

### Uploads and downloads

Upload tools take `filePath`. They read only files inside the absolute folders in `EBAY_MCP_MEDIA_DIRS`, split by `:` (`;` on Windows). They check the file type and size, and refuse a link that points outside those folders. Uploads are off without this setting.

Download tools save the file in `EBAY_DOWNLOAD_FOLDER` and return where it went. Downloads are off without this setting. The file keeps only the last part of the name eBay suggests, with unsafe characters taken out. It never replaces a file: when `report.tsv` is taken, it saves `report (1).tsv`. Only you can read a saved file (mode 600).

### Settings

| Setting | What it does |
| --- | --- |
| `EBAY_MCP_SETTINGS_FILE` | Full path of the settings file. Default `~/.ebay-mcp/.env`. Set it in the client's `env` block. |
| `EBAY_CLIENT_ID`, `EBAY_CLIENT_SECRET` | Your app keys. Required. |
| `EBAY_ENVIRONMENT` | `sandbox` (default) or `production`. |
| `EBAY_RU_NAME` | Your RuName. Only `login` needs it. |
| `EBAY_USER_REFRESH_TOKEN` | Saved by `login`. Seller calls need it. |
| `EBAY_MARKETPLACE_ID` | Marketplace header. Default `EBAY_US`. |
| `EBAY_CONTENT_LANGUAGE` | Language header. Default `en-US`. |
| `EBAY_MCP_TOOLS` | Tool families to keep. Default `all`, which leaves out [those that load only when you name them](#tools-that-load-only-when-you-name-them). |
| `EBAY_READ_ONLY` | `true` keeps only read tools. Default `false`. |
| `EBAY_MCP_MEDIA_DIRS` | Folders upload tools may read from. |
| `EBAY_DOWNLOAD_FOLDER` | Folder download tools save to. |
| `EBAY_BUYER_LOCATION` | Where the buyer is for Buy calls, such as `country=US,zip=19406`. |
| `EBAY_OAUTH_SCOPES` | The exact scopes `login` asks for, split by spaces or commas. Default: the seller scopes. |
| `EBAY_SIGNING_KEY_JWE`, `EBAY_SIGNING_PRIVATE_KEY` | Saved by `login`. Signs every call. |

[`.env.example`](../.env.example) has every setting with a short note.

## How it works

Your app keys get an app token for public calls, such as rate limits. `login` gets a seller refresh token. The server trades it for a fresh access token when the old one runs out.

A call that gets `429 Too Many Requests` is sent again up to two more times, after the `Retry-After` wait when that wait is 10 seconds or less.

`login` sends a random `state` to eBay and accepts the pasted address only when the same `state` comes back, so a sign-in link from someone else is refused. It saves secrets only to a plain file that only you can read (mode 600), in a folder only you can open. A save writes a new file and then swaps it in, so a failed save leaves the old file whole. It also creates a signing key when the settings file has none. When both signing settings are set, every call carries an [eBay digital signature](https://developer.ebay.com/develop/guides/digital-signatures-for-apis). eBay requires it for some calls by EU and UK sellers.

A call that hangs is stopped after 60 seconds, or 10 minutes for a file upload or download. A reply larger than 20 MiB (200 MiB for a download) is refused. A redirect from eBay is refused rather than followed, so your token never goes to another address. eBay's error text is cleaned of hidden terminal characters before it is shown.

Releases are published to npm with provenance from a `v*` tag only. The publish job runs in a protected `release` environment that a maintainer approves, and only admins can create `v*` tags.

## Upgrading to 5.0.0

AI apps read the new tool list on their own, so most people only need to restart theirs. Check these if you call the tools from your own code:

- `limit`, `offset` and `maxResults` are whole numbers. Send `10`, not `"10"`.
- A call that needs details is refused without them, before it reaches eBay. So is a required text that is empty.
- Five fields that did nothing are gone: `sort` in `ebay_search_by_image`, `offset` in `ebay_catalog_search`, `limit` and `continuationToken` in `ebay_account_get_subscription`, and `q` in `ebay_get_listing_set`.
- If you pick tool families, the photo command shows only when [all of its families](#sell-an-item-from-a-photo) are loaded.
- Read-only mode now also offers 11 tools that only look things up, such as `ebay_translate` and `ebay_get_listing_fees`.

## Upgrading to 4.5.0

- `ebay_create_vero_report` is now `ebay_report_vero_violations`. eBay replaced version 1 of its VeRO API with version 2, and the old address no longer answers.
- `ebay_create_signing_key` and `ebay_register_client` are back, but only when you name their families, because they return secrets into the chat.
- New listings and changes to them should move to `ebay_check_new_listing`, `ebay_publish_checked_listing` and `ebay_update_listing` before June 30, 2027. The older tools keep working until then.

## Upgrading to 4.0.0

- Move your `.env` to `~/.ebay-mcp/.env`, or set `EBAY_MCP_SETTINGS_FILE` to its full path. The server no longer reads `.env` from the folder it starts in.

## Status and scope

Active community project. It covers eBay's REST, GraphQL, Trading, Post-Order and Merchandising APIs. A test compares the tools with a list of 604 eBay operations, so a missing one fails the build. It runs over stdio only.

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
