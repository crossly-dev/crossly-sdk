/**
 * The white-label partner API, `/v1/partner/*` (docs/PARTNER-PLATFORM.md), for a partner's SERVER with its partner
 * key (`cpk_live_…`). A different principal from a seller: build it with `createPartnerClient`, which exposes only
 * this resource.
 *
 * ```ts
 * const p = createPartnerClient({ pat: process.env.CROSSLY_PARTNER_KEY! });
 * const seller = await p.partner.createSeller({ externalId: 'user_8812', country: 'US' });
 * const session = await p.partner.createConnectSession(seller.id, { platform: 'poshmark' });  // → your app's Connect SDK
 * const { token } = await p.partner.sellerToken(seller.id);                                   // → createClient({ pat: token })
 * ```
 *
 * Not here on purpose: `POST /v1/partner/connect-sessions/:id/cookies` and `/relay`. They authenticate with the
 * session's upload token, not the partner key, and are called by the Connect SDKs inside the partner's app.
 */
import type { HttpClient, IdempotencyOpts } from './_shared.js';

export interface PartnerSeller {
  id: string;
  externalId: string | null;
  email: string | null;
  name: string | null;
  country: string | null;
  suspended: boolean;
  createdAt: string;
}

export interface PartnerSellerDetail extends PartnerSeller {
  connections: Array<Record<string, unknown>>;
}

export interface PartnerSellerCreate {
  /** The seller's id in your system; create is idempotent on it. */
  externalId: string;
  email?: string;
  name?: string;
  /** ISO 3166-1 alpha-2; picks the proxy region. */
  country?: string;
}

export interface PartnerSellerPage {
  data: PartnerSeller[];
  pagination: { limit: number; nextCursor: string | null; hasMore: boolean };
}

export interface PartnerSellerToken {
  /** `cst_live_…`, 15 minutes, for the /v1 seller API: `createClient({ pat: token })`. */
  token: string;
  expiresAt: string;
  scopes: string[];
}

export type PartnerConnectSessionStatus = 'open' | 'uploaded' | 'active' | 'failed' | 'expired';

/**
 * A connect session. The create answer carries `uploadToken` (shown once) and is what you hand to your app's Connect
 * SDK: it holds secrets (upload token, relay token), never log it. `status` reads omit `uploadToken`.
 */
export interface PartnerConnectSession {
  id: string;
  sellerId: string;
  platform: string;
  accountId: string | null;
  /** `active` / `failed` / `expired` are final. */
  status: PartnerConnectSessionStatus;
  failure: string | null;
  expiresAt: string;
  createdAt: string;
  completedAt: string | null;
  login: { url: string; cookieDomains: string[]; loggedInMatchers: string[] } | null;
  relay: {
    host: string;
    port: number;
    scheme: 'https';
    username: string;
    password: string;
    hosts: string[];
    expiresAt: string;
  } | null;
  oauth: { authorizeUrl: string } | null;
  uploadToken?: string;
}

export interface PartnerUsage {
  from: string;
  to: string;
  rows: Array<{ day: string; metric: string; quantity: number }>;
  monthToDateMas: number;
  month: string;
}

export interface PartnerWebhook {
  url: string | null;
  secretSet: boolean;
  /** Present only when this call created the signing secret (the first URL): shown once. */
  secret?: string;
}

const enc = encodeURIComponent;

export class PartnerResource {
  constructor(private http: HttpClient) {}

  /** Create a managed seller, or answer the existing one for this `externalId`. */
  async createSeller(body: PartnerSellerCreate, opts: IdempotencyOpts = {}): Promise<PartnerSeller> {
    const r = await this.http.request<{ data: PartnerSeller }>({
      method: 'POST',
      path: '/v1/partner/sellers',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
    return r.data;
  }

  listSellers(params: { cursor?: string; limit?: number } = {}) {
    return this.http.request<PartnerSellerPage>({ method: 'GET', path: '/v1/partner/sellers', query: params });
  }

  async getSeller(id: string): Promise<PartnerSellerDetail> {
    const r = await this.http.request<{ data: PartnerSellerDetail }>({
      method: 'GET',
      path: `/v1/partner/sellers/${enc(id)}`,
    });
    return r.data;
  }

  /** Suspend (`true`) or reactivate (`false`) a seller: its seller tokens and marketplace work stop while suspended. */
  async setSellerSuspended(id: string, suspended: boolean): Promise<PartnerSeller> {
    const r = await this.http.request<{ data: PartnerSeller }>({
      method: 'PATCH',
      path: `/v1/partner/sellers/${enc(id)}`,
      body: { suspended },
    });
    return r.data;
  }

  /** Erase the seller and all their data (GDPR) and release their proxies. Cannot be undone. */
  deleteSeller(id: string) {
    return this.http.request<{ data: { id: string; deleted: true } }>({
      method: 'DELETE',
      path: `/v1/partner/sellers/${enc(id)}`,
    });
  }

  /** A 15-minute seller token for the /v1 seller API. `scopes` narrows it; omitted = every scope it may hold. */
  async sellerToken(id: string, body: { scopes?: string[] } = {}): Promise<PartnerSellerToken> {
    const r = await this.http.request<{ data: PartnerSellerToken }>({
      method: 'POST',
      path: `/v1/partner/sellers/${enc(id)}/tokens`,
      body,
    });
    return r.data;
  }

  /** Open a connect session (leases the seller's proxy within your caps). One per attempt. */
  async createConnectSession(
    sellerId: string,
    body: { platform: string; accountId?: string; newAccount?: boolean },
    opts: IdempotencyOpts = {},
  ): Promise<PartnerConnectSession> {
    const r = await this.http.request<{ data: PartnerConnectSession }>({
      method: 'POST',
      path: `/v1/partner/sellers/${enc(sellerId)}/connect-sessions`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
    return r.data;
  }

  /** A connect session's status: `active` / `failed` are final. */
  async getConnectSession(id: string): Promise<PartnerConnectSession> {
    const r = await this.http.request<{ data: PartnerConnectSession }>({
      method: 'GET',
      path: `/v1/partner/connect-sessions/${enc(id)}`,
    });
    return r.data;
  }

  /** Daily usage rows and month-to-date monthly active sellers. `from` / `to`: YYYY-MM-DD (UTC). */
  async usage(params: { from?: string; to?: string } = {}): Promise<PartnerUsage> {
    const r = await this.http.request<{ data: PartnerUsage }>({
      method: 'GET',
      path: '/v1/partner/usage',
      query: params,
    });
    return r.data;
  }

  async getWebhook(): Promise<PartnerWebhook> {
    const r = await this.http.request<{ data: PartnerWebhook }>({ method: 'GET', path: '/v1/partner/webhook' });
    return r.data;
  }

  /** Set (https, public) or clear (`null`) the webhook URL. The first URL also answers the signing secret, once. */
  async setWebhook(url: string | null): Promise<PartnerWebhook> {
    const r = await this.http.request<{ data: PartnerWebhook }>({
      method: 'PUT',
      path: '/v1/partner/webhook',
      body: { url },
    });
    return r.data;
  }

  /** A new signing secret, shown once; the old one stops at once. */
  async rotateWebhookSecret(): Promise<{ secret: string }> {
    const r = await this.http.request<{ data: { secret: string } }>({
      method: 'POST',
      path: '/v1/partner/webhook/rotate-secret',
    });
    return r.data;
  }

  /** The partner-level BYOK AI key used for every managed seller without one. Stored encrypted, never returned. */
  setAiKey(body: { provider: string; apiKey: string }) {
    return this.http.request<{ data: { provider: string; last4: string; updatedAt: string } }>({
      method: 'PUT',
      path: '/v1/partner/ai-key',
      body,
    });
  }
}
