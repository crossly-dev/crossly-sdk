# Crossly TypeScript SDK

[![npm @crossly/sdk](https://img.shields.io/npm/v/@crossly/sdk?label=%40crossly%2Fsdk)](https://www.npmjs.com/package/@crossly/sdk) [![npm @crossly/buyer-sdk](https://img.shields.io/npm/v/@crossly/buyer-sdk?label=%40crossly%2Fbuyer-sdk)](https://www.npmjs.com/package/@crossly/buyer-sdk) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) [![Docs](https://img.shields.io/badge/docs-crossly.net-0a7cff.svg)](https://crossly.net/docs/api-sdk)

Official TypeScript clients for the Crossly APIs. Zero runtime dependencies.

**[Crossly](https://crossly.net)** is the crosslisting platform for resellers: list an item once to eBay, Poshmark, Mercari, Depop, Grailed, Etsy and more, keep one inventory synced across every marketplace, and delist sold items everywhere automatically. This SDK is its REST API for Node, Deno, Bun and browsers.

- [Create a free Crossly account](https://crossly.net/register)
- [TypeScript SDK guide](https://crossly.net/docs/api-sdk)
- [API quickstart](https://crossly.net/docs/api-quickstart)
- [Get a personal access token](https://crossly.net/guides/personal-access-tokens)

Crossly has two APIs with separate keys: the **seller** API runs a store, the **buyer** API is for shoppers. Each has its own package in this repo.

| Folder | Package | For |
|---|---|---|
| [`seller/`](./seller) | `@crossly/sdk` | the seller API: inventory, listings, crossposting, orders, automations |
| [`buyer/`](./buyer) | `@crossly/buyer-sdk` | the buyer API: cart, orders, wishlists, offers and cashback for shoppers |

```bash
npm install @crossly/sdk
npm install @crossly/buyer-sdk
```

Each folder has its own README with setup and examples. Docs: https://crossly.net/docs/api-sdk

## Links

- [Crossly](https://crossly.net): list once, sell on eBay, Poshmark, Mercari, Depop, Etsy and more
- [Create a free Crossly account](https://crossly.net/register)
- [Documentation](https://crossly.net/docs/api-sdk)
- [All Crossly developer tools](https://github.com/crossly-dev)

## License

[MIT](LICENSE)

_Synced from the Crossly monorepo at 154a6e6529. Open issues here; pull requests are welcome but are applied upstream._
