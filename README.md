<p align="center">
  <a href="https://crossly.net"><img src="https://crossly.net/logo.png" alt="Crossly" height="64"></a>
</p>
<h1 align="center">Crossly TypeScript SDK</h1>
<p align="center">Official TypeScript clients for the Crossly APIs. Zero runtime dependencies.</p>
<p align="center">
  <a href="https://crossly.net"><img src="https://raw.githubusercontent.com/crossly-dev/.github/main/badges/official-sdk.svg" alt="Official Crossly SDK" height="28"></a><br>
  <a href="https://www.npmjs.com/package/@crossly/sdk"><img src="https://img.shields.io/npm/v/@crossly/sdk?label=%40crossly%2Fsdk" alt="npm @crossly/sdk"></a>
  <a href="https://www.npmjs.com/package/@crossly/buyer-sdk"><img src="https://img.shields.io/npm/v/@crossly/buyer-sdk?label=%40crossly%2Fbuyer-sdk" alt="npm @crossly/buyer-sdk"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/crossly-dev/crossly-sdk" alt="License"></a>
  <a href="https://github.com/crossly-dev/crossly-sdk/actions/workflows/ci.yml"><img src="https://github.com/crossly-dev/crossly-sdk/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI"></a>
  <a href="https://scorecard.dev/viewer/?uri=github.com/crossly-dev/crossly-sdk"><img src="https://api.securityscorecards.dev/projects/github.com/crossly-dev/crossly-sdk/badge" alt="OpenSSF Scorecard"></a>
  <a href="https://www.bestpractices.dev/projects/18991"><img src="https://www.bestpractices.dev/projects/18991/badge" alt="OpenSSF Best Practices"></a>
</p>
<p align="center">
  <a href="https://crossly.net/docs">Docs</a> ·
  <a href="https://crossly.net/docs/api-sdk">Guide</a> ·
  <a href="https://crossly.net/register">Free account</a> ·
  <a href="https://github.com/crossly-dev">All Crossly repos</a>
</p>

## Quick start

```bash
npm install @crossly/sdk
npm install @crossly/buyer-sdk
```

Seller API (run a store):

```ts
import { createClient } from '@crossly/sdk';

const crossly = createClient({ pat: process.env.CROSSLY_PAT! });

const item = await crossly.inventory.create({
  defaultTitle: 'Vintage Levi 501s, dark wash',
  size: '32x32',
  condition: 'good',
  images: ['https://cdn.example.com/jeans-1.jpg'],
});

await crossly.listings.create({
  inventoryItemId: item.id as string,
  platforms: ['poshmark', 'mercari', 'depop'],
  data: { title: 'Vintage Levi 501s, dark wash', price: 48, description: 'Dark wash, 32x32.' },
});
```

Buyer API (a shopper's own cart, orders and offers):

```ts
import { createBuyerClient } from '@crossly/buyer-sdk';

const crossly = createBuyerClient({ token: process.env.CROSSLY_BUYER_TOKEN! });
const cart = await crossly.cart.get();
const quote = await crossly.cart.quote();
```

## Packages in this repo

Crossly has two APIs with separate keys: the **seller** API runs a store, the **buyer** API is for shoppers. Each has its own package in this repo.

| Folder | Package | For |
|---|---|---|
| [`seller/`](./seller) | [`@crossly/sdk`](https://www.npmjs.com/package/@crossly/sdk) | the seller API: inventory, listings, crossposting, orders, automations |
| [`buyer/`](./buyer) | [`@crossly/buyer-sdk`](https://www.npmjs.com/package/@crossly/buyer-sdk) | the buyer API: cart, orders, wishlists, offers and cashback for shoppers |

Each folder has its own README with setup and examples. Docs: https://crossly.net/docs/api-sdk

## Authentication

- **Seller SDK:** a Personal Access Token (`crossly_pat_...`). Mint one in the Crossly web app under Settings, scope it to what your integration needs ([guide](https://crossly.net/guides/personal-access-tokens)), and pass it as `pat`.
- **Buyer SDK:** a buyer OAuth token with `buyer:*` scopes (an Atlas access token). A seller Personal Access Token is refused at construction.

Both need Node 18+, a modern browser, Deno or Bun.

## Running the tests

Each package has its own test suite ([Vitest](https://vitest.dev)). From a clone of this repo, with Node 22:

```bash
cd seller        # or: cd buyer
npm install
npm run build
npm test
```

The [CI workflow](.github/workflows/ci.yml) runs these steps for every package on each push and pull request, and prints a coverage summary. New features and bug fixes come with tests: see [Contributing](https://github.com/crossly-dev/.github/blob/main/CONTRIBUTING.md#tests).

## Releases

Every version is on the [releases page](https://github.com/crossly-dev/crossly-sdk/releases) with what changed in it, and in each package's changelog ([seller](seller/CHANGELOG.md), [buyer](buyer/CHANGELOG.md)).

## Links

**[Crossly](https://crossly.net)** is the crosslisting platform for resellers: list an item once to eBay, Poshmark, Mercari, Depop, Grailed, Etsy and more, keep one inventory synced across every marketplace, and delist sold items everywhere automatically. This SDK is its REST API for Node, Deno, Bun and browsers.

- [Create a free Crossly account](https://crossly.net/register)
- [TypeScript SDK guide](https://crossly.net/docs/api-sdk)
- [API quickstart](https://crossly.net/docs/api-quickstart)
- [Get a personal access token](https://crossly.net/guides/personal-access-tokens)
- [Crossly: list once, sell on eBay, Poshmark, Mercari, Depop, Etsy and more](https://crossly.net)
- [All Crossly developer tools](https://github.com/crossly-dev)

## Help

Questions or bugs: [support@crossly.net](mailto:support@crossly.net), [crossly.net/contact](https://crossly.net/contact), or open an issue here.

## License

[MIT](LICENSE)

_Synced from the Crossly monorepo at f4b68a69c2. Open issues here; pull requests are welcome but are applied upstream._

---

<p align="center">
  <a href="https://crossly.net"><img src="https://raw.githubusercontent.com/crossly-dev/.github/main/badges/crossly.svg" alt="Crossly"></a>
</p>
<p align="center">
  <b>Crossly</b>: list once, sell everywhere.<br>
  <a href="https://crossly.net">Website</a> · <a href="https://crossly.net/docs">API docs</a> · <a href="https://github.com/crossly-dev/crossly-sdk">SDK</a> · <a href="https://github.com/crossly-dev/crossly-cli">CLI</a> · <a href="https://github.com/crossly-dev/crossly-mcp">MCP</a> · <a href="https://github.com/crossly-dev">All repos</a>
</p>
