/**
 * HTTP transport for the Crossly Buyer API.
 *
 * ── WHY THIS IS NOT IMPORTED FROM @crossly/sdk ───────────────────────
 * The seller SDK's headline property is ZERO runtime dependencies, and so is
 * this one's: a buyer SDK that pulled the entire seller client in would ship a
 * shopper's app every store-management type in the catalogue, and would tie
 * the two release cycles together for no benefit. What the two share — token
 * shape, base URL, query building, the request/timeout/envelope→error core and
 * Retry-After — is ./transport, a byte-identical copy of the seller SDK's
 * src/transport (guarded by transport-copy.test.ts), compiled into each build.
 *
 * ── THE TOKEN IS A DIFFERENT PRINCIPAL, NOT A SMALLER ONE ────────────
 * A seller PAT does not authenticate these endpoints and a buyer token does
 * not authenticate a seller's. They are separate identities that happen to
 * share a user row. The client says so on the failure path rather than letting
 * it surface as an unexplained 401 twenty lines later.
 */
import { CrosslyBuyerAPIError, CrosslyBuyerConfigError } from './errors.js';
import {
  buildRequestUrl,
  looksLikeAccessTokenJwt,
  PRODUCTION_BASE_URL,
  resolveBaseUrl,
  sendJson,
  type QueryParams,
} from './transport/index.js';

// The shared transport core (./transport); re-exported from here, where
// callers have always found them.
export { looksLikeAccessTokenJwt } from './transport/index.js';
export type { QueryParams } from './transport/index.js';

/**
 * Buyer tokens are OAuth-issued. There is no buyer equivalent of a personal
 * access token: a shopper authorises an app through the consent screen, and
 * the grant is what carries the `buyer:*` scopes.
 *
 * One shape: an access token from Atlas (https://crossly.net/atlas, Crossly's
 * OAuth server since 2026-11), which is a JWT. The old provider's
 * `crossly_oat_…` tokens are retired: /api/v1 no longer verifies them
 * (api-kit lib/pat/verify.ts), so the client refuses them up front with the
 * way to get the right one instead of letting every request 401.
 */
/** @deprecated The retired OAuth provider's token prefix. Tokens with it are refused; kept only so the name still imports. */
export const BUYER_TOKEN_PREFIX = 'crossly_oat_';

/** Where an app learns to get an Atlas buyer token. */
const BUYER_AUTH_DOCS = 'https://crossly.net/shop/docs/authentication';

/** The seller prefix — recognised ONLY so the error can name the mistake. */
const SELLER_TOKEN_PREFIX = 'crossly_pat_';

export interface BuyerClientConfig {
  /**
   * A buyer OAuth token carrying `buyer:*` scopes: an Atlas access token (a JWT).
   *
   * Obtained by sending a shopper through the Crossly OAuth consent screen.
   * A seller Personal Access Token will NOT work here — different principal.
   */
  token: string;
  /** Override the API base — default: https://crossly.net/api */
  baseUrl?: string;
  /** Inject a fetch impl. Useful for tests, Cloudflare Workers, or older Node. */
  fetch?: typeof fetch;
  /** Default request timeout in ms. Default 30_000. */
  timeoutMs?: number;
  /** Custom User-Agent appended after the SDK identifier. */
  userAgent?: string;
}

export interface RequestOptions {
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  path: string;
  query?: QueryParams;
  body?: unknown;
  idempotencyKey?: string;
  timeoutMs?: number;
  signal?: AbortSignal;
}

const SDK_VERSION = '0.2.0';

export class BuyerHttpClient {
  private readonly token: string;
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;
  private readonly defaultTimeoutMs: number;
  private readonly userAgent: string;

  constructor(config: BuyerClientConfig) {
    if (!config.token) {
      throw new CrosslyBuyerConfigError(
        'A buyer OAuth token is required: an Atlas access token (a JWT) from sending the shopper through ' +
          `Crossly's authorization flow. See ${BUYER_AUTH_DOCS}.`,
      );
    }

    // Naming the specific mistake, because this is the one people will make.
    // A seller PAT is the token a developer already has in their shell, and
    // silently forwarding it produces a 401 from a completely different
    // subsystem with no hint that the token KIND was wrong.
    if (config.token.startsWith(SELLER_TOKEN_PREFIX)) {
      throw new CrosslyBuyerConfigError(
        'That is a seller Personal Access Token (crossly_pat_…). The Buyer API is a ' +
          'separate principal and will reject it. You need a buyer OAuth token ' +
          '(an Atlas access token, a JWT) carrying buyer:* scopes. If you meant to manage a store, ' +
          'use @crossly/sdk instead.',
      );
    }

    if (config.token.startsWith(BUYER_TOKEN_PREFIX)) {
      throw new CrosslyBuyerConfigError(
        `That is a retired ${BUYER_TOKEN_PREFIX}… token from Crossly's old OAuth server; the API no longer accepts ` +
          'them. Send the shopper through the Atlas authorization flow (https://crossly.net/atlas/oauth2/authorize, ' +
          `PKCE, buyer:* scopes) and use the access token it returns (a JWT). See ${BUYER_AUTH_DOCS}.`,
      );
    }

    if (!looksLikeAccessTokenJwt(config.token)) {
      throw new CrosslyBuyerConfigError(
        'A buyer OAuth token is required: an Atlas access token (a JWT, three dot-separated parts starting "eyJ"); ' +
          `got one starting "${config.token.slice(0, 8)}…". See ${BUYER_AUTH_DOCS}.`,
      );
    }

    this.token = config.token;
    // Fixed production default: buyer tokens have no sandbox form.
    this.baseUrl = resolveBaseUrl(config.baseUrl, PRODUCTION_BASE_URL);
    this.fetchImpl = config.fetch ?? globalThis.fetch;
    if (!this.fetchImpl) {
      throw new CrosslyBuyerConfigError(
        'No global fetch found. Pass a `fetch` impl in createBuyerClient({ fetch }), or run on Node 18+.',
      );
    }
    this.defaultTimeoutMs = config.timeoutMs ?? 30_000;
    this.userAgent = `crossly-buyer-sdk/${SDK_VERSION}${config.userAgent ? ` ${config.userAgent}` : ''}`;
  }

  async request<T>(opts: RequestOptions): Promise<T> {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.token}`,
      Accept: 'application/json',
      'User-Agent': this.userAgent,
    };
    if (opts.idempotencyKey) headers['Idempotency-Key'] = opts.idempotencyKey;

    return sendJson<T>({
      fetchImpl: this.fetchImpl,
      url: buildRequestUrl(this.baseUrl, opts.path, opts.query),
      method: opts.method,
      headers,
      body: opts.body,
      timeoutMs: opts.timeoutMs ?? this.defaultTimeoutMs,
      signal: opts.signal,
      toError: (status, payload, body, retryAfterSeconds) =>
        new CrosslyBuyerAPIError(status, payload, body, retryAfterSeconds),
    });
  }
}
