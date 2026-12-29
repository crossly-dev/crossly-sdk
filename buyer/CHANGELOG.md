# @crossly/buyer-sdk

## 0.2.4

_2026-12-29_

Covers every version published after 0.1.0: those releases had no entry here.

- CrosslyBuyerAPIError now carries retryAfterSeconds from the Retry-After header (429, quota 402), as CrosslyAPIError does. Both SDKs build their request, error and token-shape handling from one shared transport core compiled into each package; no runtime dependency is added and class names, exports and instanceof behaviour are unchanged.
- Wire types and an operation table generated from the published v1 OpenAPI spec. New subpaths: `@crossly/sdk/api-types` and `@crossly/buyer-sdk/api-types` (types only: every component schema, `ApiOperations` by operationId, `ApiRoutes` by `METHOD /path`, `ApiResponse<Id>` / `ApiBody<Id>` / `ApiQuery<Id>` / `ApiPathParams<Id>`), and `@crossly/sdk/operations` / `@crossly/buyer-sdk/operations` (`OPERATIONS`: method, path, path params, declared query, body, query-vs-body placement; `buildOperationRequest`, `matchOperation`). The MCP package carries the spec-derived input schema of every seller operation (`src/generated/input-schemas.ts`). Existing resources and tools are unchanged.
- Sandbox: the separate sandbox host (sandbox.crossly.net) is retired. Every token, `_test_` included, now defaults to https://crossly.net/api, where a test token acts on the sandbox seller it was minted for (Settings → API & developers → Sandbox). `SANDBOX_BASE_URL` is kept as an export and equals the production base.
- Fractional options on Crossly prices (wsOpts). SDK: `vaultMarkets.options` (overview, series, chain, implied vol, contract, book, daily prices, settlement, quote, place / list / cancel orders, positions, payoff, margin, hedges, covered calls, practice). MCP: 36 `*_vault_option*` tools; CLI: the `vault-markets-options` command group. Buyer SDK / MCP / CLI: read-only `optionSeries`, `optionChain`, `optionImpliedVol`, `optionPositions`.
- Fractional options to industry standard (round 14, r14Opts). SDK: `vaultMarkets.optionsPro` (strategy kinds and preview, place / list / cancel strategies at one net price, the combo book, strategy RFQ, analytics, portfolio risk, roll, auto-close, notices, practice strategies). MCP / CLI: 22 strategy, analytics, risk and order-handling tools. Buyer SDK / MCP / CLI: read-only `optionStrategies`, `optionAnalytics`, `optionRisk`, `optionStrategyOrders`, `optionNotices`.
- Vault Shares: fractional shares of vaulted items (series, offerings, share book, buyouts, practice)

## 0.1.0

_Baseline: the version published before changesets (2026-10-12). Earlier history is in the monorepo's git log; every release from here is recorded by `node scripts/changeset.mjs version`._
