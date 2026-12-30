# ebay-mcp

**Run your eBay store by talking to Claude, Cursor or any other AI app that supports [MCP](https://modelcontextprotocol.io).**

```
You     Which orders are paid but not shipped yet?
AI      Three. The oldest is from Monday.

You     Mark that one as shipped with USPS, tracking 9400 1000 0000 0000 0000 00.
AI      Done. The buyer can see the tracking number.

You     The buyer of the blue lamp wants $5 back because of a scratch. Refund it.
AI      That sends $5.00 to the buyer and can't be undone. Should I?
```

Your AI app uses eBay's API directly, so it makes the change instead of telling you where to click in Seller Hub. There are 574 tools, for listings, orders, refunds, returns, offers, messages, ads, payouts and more. It is free, open source, and runs on your own computer with your own eBay keys.

To set it up you need Node.js, a free eBay developer account and a terminal. You can practice in eBay's sandbox first, where no order, buyer or money is real.

[Set it up](#set-it-up) · [Full guide](docs/guide.md) · [npm](https://www.npmjs.com/package/ebay-mcp)

## How it compares

eBay has [its own MCP server](https://github.com/eBay/npm-public-api-mcp), and on a live store [it only reads](https://github.com/eBay/npm-public-api-mcp#%EF%B8%8F-important-limitations). It can show you the return that is waiting, and then you go to eBay and handle it yourself. We built this one so the AI can handle the return too.

| | ebay-mcp | eBay's own MCP server |
| --- | --- | --- |
| Look things up | Yes | Yes |
| Ship, refund, reprice, answer offers | Yes | No, reads only |
| Try it in eBay's sandbox | Yes | Not supported |
| How the AI finds the right action | A separate, described tool for each one | It searches eBay's docs, then builds the call itself |
| Made and supported by eBay | No, by the community | Yes |

Checked on December 30, 2026. If you only want to look things up, use eBay's.

A hosted connector is quicker to set up, because you only sign in. The trade is that your eBay sign-in and your store's data then pass through that company's servers. An eBay library for Node or Python gives you full control too, but you write the program around it yourself.

## Problems it solves

**A wrong call can cost you money.** An AI chooses a tool by reading its description, and in eBay's docs the important part can come late. eBay's text for deleting an offer starts with unpublished offers, and only later says that it can also end your live listing. We rewrote these texts, so the AI reads the effect first. Tools that change your store are also marked, which lets your AI app ask you before it runs one.

**eBay's errors come late and say little.** With the photo command, eBay checks the new listing before anything goes live. You see the problems and the fees, and what gets published is the exact listing that passed.

**You may not want an AI changing your live store yet.** Set `EBAY_READ_ONLY=true` and the tools that change something are not loaded at all, so the AI has nothing to call by mistake. I would keep it on for the first weeks.

**You shouldn't have to give your eBay sign-in to another company.** There is no server of ours in between. Your keys are saved in a file on your computer and calls go straight to eBay. What the AI reads does reach the AI app you chose, the same as anything you type there.

**eBay is switching off its older selling calls.** Creating and revising a listing the old way [stops on June 30, 2027](https://developer.ebay.com/updates/api-deprecation-status), and tools built only on those calls stop with it. This server has the new calls next to the old ones, so you can move before that date.

## Set it up

You need [Node.js](https://nodejs.org/) 24 or newer and a free [eBay developer account](https://developer.ebay.com/).

**1. Get your sandbox keys.** In eBay's [Developer Portal](https://developer.ebay.com/my/keys), copy the **App ID** and **Cert ID**. Then open **User Tokens**, **Get a Token from eBay via Your Application**, and copy the **RuName**. It is eBay's name for the address you return to after signing in.

**2. Save them** in `~/.ebay-mcp/.env` (on Windows, `%USERPROFILE%\.ebay-mcp\.env`):

```sh
EBAY_CLIENT_ID=your-app-id
EBAY_CLIENT_SECRET=your-cert-id
EBAY_ENVIRONMENT=sandbox
EBAY_RU_NAME=your-ru-name
```

**3. Sign in as the seller.** eBay's page opens in your browser. After you accept, paste the address you land on into the terminal.

```sh
npx -y ebay-mcp login
npx -y ebay-mcp check
```

`check` tests your keys and your sign-in, and tells you what is missing. It never shows a secret.

**4. Add it to your AI app.** In Claude Code:

```sh
claude mcp add ebay -- npx -y ebay-mcp
```

Claude Desktop, Cursor and most others take this:

```json
{
  "mcpServers": {
    "ebay": { "command": "npx", "args": ["-y", "ebay-mcp"] }
  }
}
```

Now ask: **"Show me my last orders."** A new sandbox seller has none yet, so an empty list means that it works.

**To move to your real store,** put your production keys in the same file, set `EBAY_ENVIRONMENT=production` and `EBAY_READ_ONLY=true`, and sign in again. Remove `EBAY_READ_ONLY` when you want the AI to make changes.

## Things to ask

- "Which of my listings got views this month but no sales?"
- "Lower the price of these ten listings by 10%. Show me the new prices before you change them."
- "What did eBay pay me in November, and how much went to fees?"
- "What are other sellers asking for this camera, used and in good condition?"
- "Go through the open return requests with me, one at a time."
- "List this item from a photo." On eBay US, eBay suggests the title, category and details, and you add the price and condition. [How the photo command works](docs/guide.md#sell-an-item-from-a-photo)

## Before you rely on it

- **In production, changes are real and some can't be undone**, such as a refund. Whether you are asked first depends on your AI app, so check its settings before you turn read-only mode off.
- **The sandbox can't show everything.** The photo suggestions there are made up, and a few tools work only with production keys.
- **Refunds, ads and listings with fees are available as soon as read-only mode is off.** Buying and bidding stay off until you [turn them on by name](docs/guide.md#tools-that-load-only-when-you-name-them).
- **Some tools need a permission that the normal production sign-in doesn't ask for**: returns, buyers' offers, and checking and publishing listings the new way. Your eBay app must have it first. [How to add one](docs/guide.md#graphql-tools)
- **Some eBay APIs are open only to apps eBay approves**, such as sold prices from the last 90 days.
- **457 tools load by default, which is too many for some AI apps.** You can [load only the ones you need](docs/guide.md#pick-fewer-tools), such as `EBAY_MCP_TOOLS=sell-inventory,sell-fulfillment`.

## More

- [Full guide](docs/guide.md): every setting, each group of tools, uploads and downloads, upgrading, and how your sign-in is protected
- [Something doesn't work](docs/guide.md#help)
- [Ask a question or report a problem](https://github.com/YosefHayim/ebay-mcp/issues)
- [Work on the code](docs/guide.md#development)

MIT license. This is a community project. It is not made, approved or supported by eBay Inc.
