<p align="center">
  <a href="https://crossly.net"><img src="https://crossly.net/logo.png" alt="Crossly" height="64"></a>
</p>
<h1 align="center">@crossly/buyer-sdk</h1>
<p align="center">The official TypeScript SDK for the Crossly buyer API: a shopper's cart, orders, wishlists, offers and cashback.</p>
<p align="center">
  <a href="https://crossly.net"><img src="https://raw.githubusercontent.com/crossly-dev/.github/main/badges/official-sdk.svg" alt="Official Crossly SDK" height="28"></a><br>
  <a href="https://www.npmjs.com/package/@crossly/buyer-sdk"><img src="https://img.shields.io/npm/v/@crossly/buyer-sdk" alt="npm version"></a>
  <a href="https://www.npmjs.com/package/@crossly/buyer-sdk"><img src="https://img.shields.io/npm/dm/@crossly/buyer-sdk" alt="npm downloads"></a>
  <a href="https://github.com/crossly-dev/crossly-sdk/blob/main/LICENSE"><img src="https://img.shields.io/github/license/crossly-dev/crossly-sdk" alt="License"></a>
</p>
<p align="center">
  <a href="https://crossly.net/docs">Docs</a> ·
  <a href="https://crossly.net/shop/docs">Guide</a> ·
  <a href="https://crossly.net/register">Free account</a> ·
  <a href="https://github.com/crossly-dev">All Crossly repos</a>
</p>

## Quick start

```bash
npm install @crossly/buyer-sdk
```

You need a buyer OAuth token (see [This is not the seller SDK](#this-is-not-the-seller-sdk)); a seller Personal Access Token is refused.

```ts
import { createBuyerClient } from '@crossly/buyer-sdk';

const crossly = createBuyerClient({ token: process.env.CROSSLY_BUYER_TOKEN! });

const cart = await crossly.cart.get();
const quote = await crossly.cart.quote();

await crossly.offers.make({
  listingSlug: 'vintage-levis-501',
  amountCents: 4500,
}, { idempotencyKey: crypto.randomUUID() });
```

## This is not the seller SDK

Crossly exposes **two APIs** over one hostname, and they authenticate **different principals**:

| | [`@crossly/sdk`](https://github.com/crossly-dev/crossly-sdk) | `@crossly/buyer-sdk` |
|---|---|---|
| acts on | a seller's **store** | a person's **own shopping** |
| token | `crossly_pat_…` or seller `crossly_oat_…` | buyer OAuth token: an Atlas access token (a JWT). Retired `crossly_oat_…` tokens are refused |
| scopes | `<domain>:<read\|write>` | `buyer:*` |
| examples | listings, crossposting, fulfilment | cart, orders, wishlists, offers |

A seller Personal Access Token **will not work here**, even for the same human with one Crossly account. That is the design: a token minted from an emailed shopping link can authorise an app to read its own orders and can never authorise one to touch a store.

The client refuses a seller PAT at construction with a message that says so, rather than letting it surface as an unexplained 401.

## Nothing here spends money

`cart.quote()` prices a basket. `offers.make()` proposes a number. There is **no method that completes a purchase and no endpoint behind one** - paying happens on Crossly, with the person present. Treat that as a guarantee of the API rather than a gap, and never tell a user you have bought something for them.

## Resources

| namespace | methods |
|---|---|
| `profile` | `get` |
| `orders` | `list` |
| `cart` | `get`, `addItem`, `removeItem`, `quote` |
| `wishlists` | `list`, `items`, `create`, `addItem` |
| `offers` | `make` |
| `cashback` | `list` |
| `activity` | `report`, `list`, `preferences` |
| `vaultMarkets` | `worth`, `holdings`, `history`, `watchlist`, `exitQuotes`, `exitQuote`, `indexes`, `index` - read only |

`client.http` is the escape hatch for anything not wrapped yet.

## What is my vault worth

`vaultMarkets.worth()` answers it in one call, for an agent wallet or any app holding the person's token. It returns two numbers that answer different questions - keep them apart when you report them:

- **`valueCents`** - the vault at the market prices. Marks come only from trades on the Crossly order book, and `marks` splits the value into `reliableCents` (A/B marks) and `indicativeCents` (C marks, few recent trades), with `unmarkedUnits` that have no price and count at nothing. Say "indicative" when you quote a C-marked value.
- **`sellNow.proceedsCents`** - an estimate of what the units free to sell would fetch from the bids resting on the book now, one at a time down to each item's Instant Exit floor. Bids move and nothing is reserved; it is not a quote anyone holds.

Every `vaultMarkets` method is a GET. Nothing in this SDK places an order, takes an Instant Exit, lends or sells.

## Money is always in cents

Every amount this API returns is an integer number of cents - `amountCents`, `totalCents`, `bucksBalanceCents`. There are no float dollars anywhere. Divide by 100 at the edge, not in the middle.

## Cart quotes are a floor, not a total

`cart.quote()` returns `taxComplete`. When it is `false` there is no saved delivery address, so shipping and tax are incomplete and `totalCents` is a **floor**. Say so in your UI - a confident number that grows at the till is how a checkout loses someone.

## Scopes

Fine-grained on purpose. An app that reads what you bought has no automatic business knowing what you earned:

```
buyer:profile:read    buyer:orders:read
buyer:cart:read       buyer:cart:write
buyer:wishlist:read   buyer:wishlist:write
buyer:offers:write    buyer:cashback:read    buyer:cashback:write
buyer:activity:read   buyer:activity:write
buyer:catalog:read
```

`vaultMarkets` reads of your own holdings ride `buyer:orders:read` (what you own is what you bought); `indexes` / `index` are market data and need `buyer:catalog:read`.

Exported as `BUYER_SCOPES`. A 403 whose message mentions a scope means re-consent, not re-login - `err.isMissingScope` distinguishes them.

## Activity is consent-gated and deliberately narrow

`activity.report()` requires `buyer:activity:write`, which reads on the consent screen as:

> remember the items you compare while shopping: the product identifier, the store domain and its price. Never the page address or its contents.

The request shape **enforces that sentence**. There is no field for a URL, and `retailHost` is refused rather than quietly trimmed if you send one. Pass `target.com`, not `https://target.com/p/123`.

## Errors

```ts
import { CrosslyBuyerAPIError } from '@crossly/buyer-sdk';

try {
  await crossly.cashback.list();
} catch (err) {
  if (err instanceof CrosslyBuyerAPIError) {
    if (err.isMissingScope) { /* send them back through consent */ }
    console.error(err.status, err.code, err.message);
  }
}
```

## Also available

- [`@crossly/buyer-mcp`](https://github.com/crossly-dev/crossly-mcp/tree/main/buyer) - the same surface as MCP tools, for AI agents
- [`@crossly/buyer-cli`](https://github.com/crossly-dev/crossly-cli/tree/main/buyer) - `crossly-buyer` on the command line

## Help

Questions or bugs: [support@crossly.net](mailto:support@crossly.net), [crossly.net/contact](https://crossly.net/contact), or open an issue in this repo.

## License

MIT

---

<p align="center">
  <a href="https://crossly.net"><img src="https://raw.githubusercontent.com/crossly-dev/.github/main/badges/crossly.svg" alt="Crossly"></a>
</p>
<p align="center">
  <b>Crossly</b>: list once, sell everywhere.<br>
  <a href="https://crossly.net">Website</a> · <a href="https://crossly.net/docs">API docs</a> · <a href="https://github.com/crossly-dev/crossly-sdk">SDK</a> · <a href="https://github.com/crossly-dev/crossly-cli">CLI</a> · <a href="https://github.com/crossly-dev/crossly-mcp">MCP</a> · <a href="https://github.com/crossly-dev">All repos</a>
</p>
