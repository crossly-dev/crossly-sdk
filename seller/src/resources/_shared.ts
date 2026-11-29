/**
 * Shared types for SDK resources. Each resource class takes an
 * HttpClient and exposes one method per `/api/v1/*` endpoint. Wire types
 * come from the published v1 OpenAPI spec (`../generated/api-types.ts`):
 * a resource keeps its exported names as aliases of the generated types
 * (`export type VaultFeeSchedule = GetVaultMarketFeeScheduleResponse;`).
 * A shape is still written by hand only where the spec is looser than the
 * wire, publishes no schema, or the response is a file or a stream;
 * `node tools/ci/sdk-wire-aliases.mjs --report <file>` lists each one with
 * the difference that keeps it, and `--apply` moves the ones that now match.
 * Mutation methods accept `opts.idempotencyKey` — pass one on retries.
 */
export type { HttpClient } from '../client.js';
export type { JsonObject, PaginationParams, Platform } from '../types.js';

export interface IdempotencyOpts {
  idempotencyKey?: string;
}

/**
 * Store-scoped calls (Vault, Funding, Payouts, World, selling wallets and the
 * other per-store tools): `storefrontId` names the store (sent as
 * `X-Storefront-Id`). Omitted: the client's `storefrontId`, else the account's
 * default store.
 */
export interface StoreOpts {
  storefrontId?: string;
}
