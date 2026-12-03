/**
 * HTTP client that backs every resource method.
 *
 * One instance per SDK client (set up via `createClient`). Owns the PAT,
 * the base URL, and a custom `fetch` implementation if the host passed one
 * (Node 18+ has global fetch; Cloudflare Workers / older Node need a polyfill).
 *
 * Mutation methods accept an optional `idempotencyKey` which is forwarded as
 * the `Idempotency-Key` header — the server caches the first response and
 * replays it for any retry within 24h. Pass one whenever a retry would be
 * unsafe (creating orders, charging cards, etc.).
 */
import { CrosslyAPIError, CrosslyConfigError } from './errors.js';
import {
  buildRequestUrl,
  defaultBaseUrlFor,
  looksLikeAccessTokenJwt,
  resolveBaseUrl,
  sendJson,
  type QueryParams,
} from './transport/index.js';

// The token-shape check, the base-URL choice and the query type are the
// transport core both SDKs share (./transport); re-exported from here, where
// callers have always found them.
export { defaultBaseUrlFor, looksLikeAccessTokenJwt, SANDBOX_BASE_URL } from './transport/index.js';
export type { QueryParams } from './transport/index.js';

/**
 * Token kinds the API accepts. A personal token and an OAuth-issued one are
 * verified through the same path server-side; only the prefix differs.
 */
export const TOKEN_PREFIXES = ['crossly_pat_', 'crossly_oat_', 'cbx_', 'cpk_', 'cst_'] as const;

/**
 * White-label partners (docs/PARTNER-PLATFORM.md): `cpk_live_…` is a partner key, a PARTNER principal that reaches only
 * `/v1/partner/*` (use `createPartnerClient`); `cst_live_…` is a 15-minute seller token a partner mints for one of its
 * managed sellers, used like any seller token on the seller API (`createClient`).
 */
export const PARTNER_KEY_PREFIX = 'cpk_';

/**
 * `cbx_` is a third kind, and a different PRINCIPAL rather than a
 * different token for the same one.
 *
 * A `crossly_pat_`/`crossly_oat_` token acts as a Crossly seller. A `cbx_`
 * key acts as a MERCHANT on the CBX cashback rails — another marketplace
 * using Crossly as its loyalty backend, which has no Crossly seller
 * account at all. It reaches only `/v1/cbx/*`; every other route rejects
 * it server-side. Use `createCbxClient` rather than `createClient` so the
 * resource surface matches what the key can actually do.
 */
export const CBX_TOKEN_PREFIX = 'cbx_';

export interface ClientConfig {
  /**
   * A Crossly API token.
   *
   * Three kinds are valid and the API treats them alike:
   *   `crossly_pat_…`  a Personal Access Token, minted in Settings
   *   `crossly_oat_…`  issued by the legacy OAuth server to an authorized app
   *   `eyJ…`           an access token from https://crossly.net/atlas/oauth2/token (a JWT)
   *
   * The field is still named `pat` for compatibility with callers written
   * before OAuth tokens existed.
   */
  pat: string;
  /**
   * Override the API base. Default: chosen from the token — a `_test_` token
   * talks to the sandbox (https://sandbox.crossly.net/api), a `_live_` one to
   * production (https://crossly.net/api). Each environment refuses the
   * other's tokens, so the default is the only base that can work.
   */
  baseUrl?: string;
  /** Inject a fetch impl. Useful for testing, Cloudflare Workers, or older Node. */
  fetch?: typeof fetch;
  /** Default request timeout in ms. Default 30_000. */
  timeoutMs?: number;
  /** Custom User-Agent appended after the SDK identifier. */
  userAgent?: string;
  /**
   * The storefront store-scoped calls act on (sent as `X-Storefront-Id`).
   * A seller can own several stores; discount codes, wholesale, ads, rentals,
   * passports, lookbooks, the Vault, Funding, Payouts, World and selling
   * wallets each belong to ONE. Omitted: the account's default store.
   * A per-request `storefrontId` overrides it. An id that is not one of the
   * token's stores is a 404, never a fall back to another store.
   */
  storefrontId?: string;
}

export interface RequestOptions {
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  path: string;
  query?: QueryParams;
  body?: unknown;
  idempotencyKey?: string;
  /** Per-request timeout override. */
  timeoutMs?: number;
  /** Per-request signal for cancellation. Composed with the timeout signal. */
  signal?: AbortSignal;
  /** The developer sandbox's failure injection (`Crossly-Sandbox-Simulate`); ignored on live tokens. */
  sandboxSimulate?: 'none' | 'rate_limited' | 'platform_error';
  /** The store this call acts on (`X-Storefront-Id`); overrides the client's `storefrontId`. */
  storefrontId?: string;
}

const SDK_VERSION = '0.3.0';

export class HttpClient {
  private readonly pat: string;
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;
  private readonly defaultTimeoutMs: number;
  private readonly userAgent: string;
  private readonly storefrontId: string | undefined;

  constructor(config: ClientConfig) {
    // Both token kinds, because the API accepts both.
    //
    // This used to demand `crossly_pat_`, which meant an OAuth-issued
    // `crossly_oat_` token — the kind `crossly login` obtains, and one the API
    // verifies through the same path with an extra grant check — was refused
    // here before a request was ever made. The rejection came from the client,
    // so it looked like a bad token rather than a client that would not carry
    // it.
    if (!config.pat || !(TOKEN_PREFIXES.some((p) => config.pat.startsWith(p)) || looksLikeAccessTokenJwt(config.pat))) {
      throw new CrosslyConfigError(
        'A Crossly token is required: a personal token ("crossly_pat_…") or an app access token ' +
          '(a JWT from https://crossly.net/atlas/oauth2/token, or a legacy "crossly_oat_…"). ' +
          'Mint a personal token at https://crossly.net/settings under Personal ' +
          'Access Tokens, or run `crossly login` to authorize via OAuth.',
      );
    }
    this.pat = config.pat;
    this.baseUrl = resolveBaseUrl(config.baseUrl, defaultBaseUrlFor(config.pat));
    this.fetchImpl = config.fetch ?? globalThis.fetch;
    if (!this.fetchImpl) {
      throw new CrosslyConfigError(
        'No global fetch found. Pass a `fetch` impl in createClient({ fetch }), or run on Node 18+.',
      );
    }
    this.defaultTimeoutMs = config.timeoutMs ?? 30_000;
    this.userAgent = `crossly-sdk/${SDK_VERSION}${config.userAgent ? ` ${config.userAgent}` : ''}`;
    this.storefrontId = config.storefrontId || undefined;
  }

  async request<T>(opts: RequestOptions): Promise<T> {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.pat}`,
      Accept: 'application/json',
      'User-Agent': this.userAgent,
    };
    if (opts.idempotencyKey) headers['Idempotency-Key'] = opts.idempotencyKey;
    if (opts.sandboxSimulate) headers['Crossly-Sandbox-Simulate'] = opts.sandboxSimulate;
    const storefrontId = opts.storefrontId || this.storefrontId;
    if (storefrontId) headers['X-Storefront-Id'] = storefrontId;

    return sendJson<T>({
      fetchImpl: this.fetchImpl,
      url: buildRequestUrl(this.baseUrl, opts.path, opts.query),
      method: opts.method,
      headers,
      body: opts.body,
      timeoutMs: opts.timeoutMs ?? this.defaultTimeoutMs,
      signal: opts.signal,
      toError: (status, payload, body, retryAfterSeconds) =>
        new CrosslyAPIError(status, payload, body, retryAfterSeconds),
    });
  }
}
