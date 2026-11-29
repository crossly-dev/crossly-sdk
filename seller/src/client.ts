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
import { CrosslyAPIError, CrosslyConfigError, type CrosslyErrorPayload } from './errors.js';

/**
 * Token kinds the API accepts. A personal token and an OAuth-issued one are
 * verified through the same path server-side; only the prefix differs.
 */
export const TOKEN_PREFIXES = ['crossly_pat_', 'crossly_oat_', 'cbx_'] as const;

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

/**
 * An access token Atlas (https://crossly.net/atlas, Crossly's OAuth server
 * since the 2026-11 move) issued to an app: a JWT whose `aud` is
 * https://crossly.net/api/v1. Accepted like a `crossly_oat_` token; the API
 * verifies its signature, audience and the seller's grant.
 */
export function looksLikeAccessTokenJwt(token: string): boolean {
  return /^eyJ[A-Za-z0-9_-]*\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token);
}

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

/** Query parameter map — any plain object with string-keyed primitives or arrays. */
export type QueryParams = object;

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

const DEFAULT_BASE_URL = 'https://crossly.net/api';
export const SANDBOX_BASE_URL = 'https://sandbox.crossly.net/api';

/** The API base a token belongs to: sandbox for `crossly_*_test_…`, production otherwise. */
export function defaultBaseUrlFor(token: string): string {
  return /^crossly_[a-z]+_test_/.test(token) ? SANDBOX_BASE_URL : DEFAULT_BASE_URL;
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
    this.baseUrl = (config.baseUrl ?? defaultBaseUrlFor(config.pat)).replace(/\/$/, '');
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
    const url = new URL(this.baseUrl + opts.path);
    if (opts.query) {
      for (const [k, v] of Object.entries(opts.query as Record<string, unknown>)) {
        if (v === undefined || v === null || v === '') continue;
        if (Array.isArray(v)) {
          for (const item of v) url.searchParams.append(k, String(item));
        } else {
          url.searchParams.set(k, String(v));
        }
      }
    }

    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.pat}`,
      Accept: 'application/json',
      'User-Agent': this.userAgent,
    };
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
    if (opts.idempotencyKey) headers['Idempotency-Key'] = opts.idempotencyKey;
    if (opts.sandboxSimulate) headers['Crossly-Sandbox-Simulate'] = opts.sandboxSimulate;
    const storefrontId = opts.storefrontId || this.storefrontId;
    if (storefrontId) headers['X-Storefront-Id'] = storefrontId;

    // Compose timeout + user signal.
    const ctrl = new AbortController();
    const timeoutMs = opts.timeoutMs ?? this.defaultTimeoutMs;
    const timer = setTimeout(() => ctrl.abort(new Error(`Request timed out after ${timeoutMs}ms`)), timeoutMs);
    if (opts.signal) {
      if (opts.signal.aborted) ctrl.abort(opts.signal.reason);
      else opts.signal.addEventListener('abort', () => ctrl.abort(opts.signal!.reason), { once: true });
    }

    let res: Response;
    try {
      res = await this.fetchImpl(url, {
        method: opts.method,
        headers,
        body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
        signal: ctrl.signal,
      });
    } finally {
      clearTimeout(timer);
    }

    // 204 / empty.
    if (res.status === 204) return undefined as T;

    const text = await res.text();
    let parsed: unknown = undefined;
    if (text.length > 0) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = text;
      }
    }

    if (!res.ok) {
      const envelope =
        parsed && typeof parsed === 'object' ? (parsed as { error?: Partial<CrosslyErrorPayload> }).error : undefined;
      throw new CrosslyAPIError(
        res.status,
        {
          code: envelope?.code ?? `http_${res.status}`,
          message: envelope?.message ?? res.statusText ?? 'Request failed',
          details: envelope?.details,
        },
        parsed,
        retryAfterSecondsOf(res.headers?.get?.('retry-after') ?? null),
      );
    }

    return parsed as T;
  }
}

/** `Retry-After` as seconds: delta-seconds or an HTTP date (RFC 9110). */
function retryAfterSecondsOf(value: string | null): number | undefined {
  if (!value) return undefined;
  const v = value.trim();
  if (/^\d+(\.\d+)?$/.test(v)) return Number(v);
  const at = Date.parse(v);
  return Number.isNaN(at) ? undefined : Math.max(0, Math.ceil((at - Date.now()) / 1000));
}
