/**
 * The HTTP core both Crossly TypeScript SDKs share: @crossly/sdk (seller) and
 * @crossly/buyer-sdk (buyer).
 *
 * ── ONE SOURCE, TWO BUNDLED COPIES ───────────────────────────────────
 * This file (packages/sdk/src/transport/index.ts) is the source. The buyer SDK
 * carries a byte-identical copy at packages/buyer-sdk/src/transport/index.ts,
 * because each SDK is a separately published package with ZERO runtime
 * dependencies, built by plain `tsc` from its own `src/`: an import across
 * packages would either add a runtime dependency or leave `dist/` pointing
 * outside itself. A test in the buyer SDK (transport-copy.test.ts) fails the
 * moment the two differ, so edit this file and copy it across.
 *
 * Self-contained by design: no imports, no package-specific wording. Each SDK
 * keeps its own client class (token rules, headers, User-Agent) and its own
 * public error classes, which subclass the bases below.
 */

// ── Token shape ──────────────────────────────────────────────────────

/**
 * A compact JWS (three base64url parts, header first): an access token from
 * Atlas (https://crossly.net/atlas, Crossly's OAuth server since 2026-11).
 * Shape only; the API verifies its signature, audience and grant.
 */
export function looksLikeAccessTokenJwt(token: string): boolean {
  return /^eyJ[A-Za-z0-9_-]*\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token);
}

// ── Base URL ─────────────────────────────────────────────────────────

export const PRODUCTION_BASE_URL = 'https://crossly.net/api';
/**
 * @deprecated The separate sandbox deployment (sandbox.crossly.net) was retired: the sandbox runs on production,
 * where a `crossly_*_test_…` token acts on the sandbox seller it was minted for. Kept as an export so existing
 * imports still compile; it is the production base.
 */
export const SANDBOX_BASE_URL = PRODUCTION_BASE_URL;

/**
 * The API base a token belongs to: production for every token. Live and test tokens share one Crossly; the API
 * decides what a test token may act on (https://crossly.net/docs/api-app-sandbox).
 */
export function defaultBaseUrlFor(_token: string): string {
  return PRODUCTION_BASE_URL;
}

/** The configured base when given, else `fallback`; never with a trailing slash. */
export function resolveBaseUrl(configured: string | undefined, fallback: string): string {
  return (configured ?? fallback).replace(/\/$/, '');
}

// ── Errors ───────────────────────────────────────────────────────────

/**
 * Structured error envelope from the Crossly API. Responses on 4xx/5xx look like
 *   { "error": { "code": "rate_limited", "message": "...", "details": {...} } }
 */
export interface CrosslyErrorPayload {
  code: string;
  message: string;
  details?: unknown;
  /** False: the same request gets the same answer until something changes (body, setup, plan). Absent on old APIs. */
  retryable?: boolean;
  /** Where this code is documented. */
  docsUrl?: string;
}

/** The base of every SDK's API error class; each SDK sets its own `name`. */
export class CrosslyApiErrorBase extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;
  /** Raw response body — useful for debugging unfamiliar errors. */
  readonly body?: unknown;
  /**
   * Seconds from the `Retry-After` header, when the API sent one: a 429
   * (`rate_limited`, `retry_storm`) or a 402 `plan_limit_reached` on a monthly
   * quota (until `details.resetsAt`). Retrying sooner gets the same answer.
   */
  readonly retryAfterSeconds?: number;
  /**
   * Whether sending the same request again can succeed (`error.retryable`): false means stop and fix the cause or
   * show the user `details.requirements`; true means retry after `retryAfterSeconds` or with backoff.
   */
  readonly retryable?: boolean;
  /** The documentation of this error code (`error.docsUrl`). */
  readonly docsUrl?: string;

  constructor(status: number, payload: CrosslyErrorPayload, body?: unknown, retryAfterSeconds?: number) {
    super(payload.message);
    this.status = status;
    this.code = payload.code;
    this.details = payload.details;
    this.body = body;
    if (retryAfterSeconds !== undefined) this.retryAfterSeconds = retryAfterSeconds;
    if (payload.retryable !== undefined) this.retryable = payload.retryable;
    if (payload.docsUrl !== undefined) this.docsUrl = payload.docsUrl;
  }
}

/** The base of every SDK's misconfiguration error class (a missing or wrong-kind token, no fetch). */
export class CrosslyConfigErrorBase extends Error {}

/** `Retry-After` as seconds: delta-seconds or an HTTP date (RFC 9110). */
export function retryAfterSecondsOf(value: string | null): number | undefined {
  if (!value) return undefined;
  const v = value.trim();
  if (/^\d+(\.\d+)?$/.test(v)) return Number(v);
  const at = Date.parse(v);
  return Number.isNaN(at) ? undefined : Math.max(0, Math.ceil((at - Date.now()) / 1000));
}

/** The error envelope of a parsed failure body, with the HTTP status standing in for anything missing. */
export function errorPayloadOf(status: number, statusText: string, parsed: unknown): CrosslyErrorPayload {
  const envelope =
    parsed && typeof parsed === 'object' ? (parsed as { error?: Partial<CrosslyErrorPayload> }).error : undefined;
  return {
    code: envelope?.code ?? `http_${status}`,
    message: envelope?.message ?? statusText ?? 'Request failed',
    details: envelope?.details,
    ...(typeof envelope?.retryable === 'boolean' ? { retryable: envelope.retryable } : {}),
    ...(typeof envelope?.docsUrl === 'string' ? { docsUrl: envelope.docsUrl } : {}),
  };
}

/** Builds the SDK's own API error class from a failed response. */
export type ApiErrorFactory = (
  status: number,
  payload: CrosslyErrorPayload,
  body: unknown,
  retryAfterSeconds: number | undefined,
) => Error;

// ── Request ──────────────────────────────────────────────────────────

/** Query parameter map — any plain object with string-keyed primitives or arrays. */
export type QueryParams = object;

/** `base + path` with `query` appended; undefined, null and '' are dropped, arrays repeat the key. */
export function buildRequestUrl(baseUrl: string, path: string, query?: QueryParams): URL {
  const url = new URL(baseUrl + path);
  if (query) {
    for (const [k, v] of Object.entries(query as Record<string, unknown>)) {
      if (v === undefined || v === null || v === '') continue;
      if (Array.isArray(v)) {
        for (const item of v) url.searchParams.append(k, String(item));
      } else {
        url.searchParams.set(k, String(v));
      }
    }
  }
  return url;
}

export interface SendJsonOptions {
  fetchImpl: typeof fetch;
  url: URL;
  method: string;
  /** Sent as-is; `Content-Type: application/json` is added when there is a body. */
  headers: Record<string, string>;
  body?: unknown;
  timeoutMs: number;
  /** Composed with the timeout signal. */
  signal?: AbortSignal;
  toError: ApiErrorFactory;
}

/**
 * One JSON request: timeout + caller signal, 204 as `undefined`, a JSON body
 * parsed (a non-JSON body returned as text), and any non-2xx thrown through
 * `toError` with the envelope and the `Retry-After` seconds.
 */
export async function sendJson<T>(opts: SendJsonOptions): Promise<T> {
  const headers = { ...opts.headers };
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';

  const ctrl = new AbortController();
  const { timeoutMs, signal } = opts;
  const timer = setTimeout(() => ctrl.abort(new Error(`Request timed out after ${timeoutMs}ms`)), timeoutMs);
  if (signal) {
    if (signal.aborted) ctrl.abort(signal.reason);
    else signal.addEventListener('abort', () => ctrl.abort(signal.reason), { once: true });
  }

  let res: Response;
  try {
    res = await opts.fetchImpl(opts.url, {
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
    throw opts.toError(
      res.status,
      errorPayloadOf(res.status, res.statusText, parsed),
      parsed,
      retryAfterSecondsOf(res.headers?.get?.('retry-after') ?? null),
    );
  }

  return parsed as T;
}
