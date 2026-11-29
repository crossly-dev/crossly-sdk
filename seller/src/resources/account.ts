import type { HttpClient, IdempotencyOpts, JsonObject, StoreOpts } from './_shared.js';
import { AccountBillingResource, type UpgradePlanBody } from './account-billing.js';
import { AnalyticsExperimentsResource, csvQuery } from './analytics-experiments.js';
import type {
  AnalyticsQueryParams,
  ComparePayload,
  CompareParams,
  DataEnvelope,
  InventoryAnalyticsParams,
  InventoryAnalyticsPayload,
  ItemAnalyticsPayload,
  MarketplaceDetailPayload,
  MarketplacesParams,
  MarketplacesPayload,
  OverviewPayload,
  PerformanceParams,
  PerformancePayload,
  SegmentDetailPayload,
  SegmentDim,
  SegmentsParams,
  SegmentsPayload,
} from '../types.js';
import type {
  CreateConnectionStoreAttachResponse,
  CreateConnectionStoreCopyResponse,
  CreateConnectionStoreDetachResponse,
  GetConnectionStoreResponse,
  GetConnectionStoreResponseData,
} from '../generated/api-types.js';

// One alias per response (no nested generics in a request call: api v1-parity.test.ts reads the calls as text).
export type AnalyticsOverviewResponse = DataEnvelope<OverviewPayload>;
export type AnalyticsPerformanceResponse = DataEnvelope<PerformancePayload>;
export type AnalyticsItemResponse = DataEnvelope<ItemAnalyticsPayload>;
export type AnalyticsCompareResponse = DataEnvelope<ComparePayload>;
export type AnalyticsMarketplacesResponse = DataEnvelope<MarketplacesPayload>;
export type AnalyticsMarketplaceResponse = DataEnvelope<MarketplaceDetailPayload>;
export type AnalyticsSegmentsResponse = DataEnvelope<SegmentsPayload>;
export type AnalyticsSegmentResponse = DataEnvelope<SegmentDetailPayload>;
export type AnalyticsInventoryResponse = DataEnvelope<InventoryAnalyticsPayload>;

/**
 * Seller analytics (`analytics:read`). The overhaul's pages (docs/ANALYTICS-API.md §9) are `overview` ...
 * `inventory` and `experiments`; every one of them answers `{ data: <payload> }`, money in integer cents and rates
 * as fractions 0-1. `summary` / `byPlatform` / `timeseries` read the same overview service (dollars, as before).
 */
export class AnalyticsResource {
  /** Listing A/B experiments (`analytics:write` to create, edit, stop, declare or delete). */
  readonly experiments: AnalyticsExperimentsResource;

  constructor(private http: HttpClient) {
    this.experiments = new AnalyticsExperimentsResource(http);
  }

  // ─── The analytics pages ──────────────────────────────────────────────
  /** KPIs with deltas, trend, by-marketplace split, top categories/brands/items, sell-through cohort, health, insights. */
  overview(params: AnalyticsQueryParams & { stores?: string[] | string } = {}) {
    return this.http.request<AnalyticsOverviewResponse>({ method: 'GET', path: '/v1/analytics/overview', query: csvQuery(params) });
  }
  /** One row per listing active or sold in the period, paged and sortable, with a 0-100 health score. */
  performance(params: PerformanceParams = {}) {
    return this.http.request<AnalyticsPerformanceResponse>({ method: 'GET', path: '/v1/analytics/performance', query: csvQuery(params) });
  }
  /** One listing in depth (404 if it is not yours). `by: 'inventory'` takes an inventory item id: `{ data: { redirectListingId } }`. */
  item(listingId: string, params: { tz?: string; by?: 'listing' | 'inventory' } = {}) {
    return this.http.request<AnalyticsItemResponse>({ method: 'GET', path: `/v1/analytics/items/${encodeURIComponent(listingId)}`, query: params });
  }
  /** 2-4 listings side by side with observational tests (the first id is A). */
  compare(params: CompareParams) {
    return this.http.request<AnalyticsCompareResponse>({ method: 'GET', path: '/v1/analytics/compare', query: csvQuery(params) });
  }
  /** Every marketplace side by side; `vs` (2-3 platforms) adds a head-to-head. */
  marketplaces(params: MarketplacesParams = {}) {
    return this.http.request<AnalyticsMarketplacesResponse>({ method: 'GET', path: '/v1/analytics/marketplaces', query: csvQuery(params) });
  }
  /** One marketplace in depth (404 for an unknown platform id). */
  marketplace(platform: string, params: AnalyticsQueryParams = {}) {
    return this.http.request<AnalyticsMarketplaceResponse>({ method: 'GET', path: `/v1/analytics/marketplaces/${encodeURIComponent(platform)}`, query: csvQuery(params) });
  }
  /** Niches along one dimension (category, brand, size, priceBand, ...); rows under minN are flagged lowSample. */
  segments(params: SegmentsParams = {}) {
    return this.http.request<AnalyticsSegmentsResponse>({ method: 'GET', path: '/v1/analytics/segments', query: csvQuery(params) });
  }
  /** One niche in depth. `key` is a segments row's key. */
  segment(dim: SegmentDim, key: string, params: AnalyticsQueryParams = {}) {
    return this.http.request<AnalyticsSegmentResponse>({ method: 'GET', path: `/v1/analytics/segments/${encodeURIComponent(dim)}/${encodeURIComponent(key)}`, query: csvQuery(params) });
  }
  /** Unsold stock: aging, worst 20, shelf history, cohort sell-through at `maturity` days, velocity, health. */
  inventory(params: InventoryAnalyticsParams = {}) {
    return this.http.request<AnalyticsInventoryResponse>({ method: 'GET', path: '/v1/analytics/inventory', query: csvQuery(params) });
  }

  // ─── Rolling-window KPIs (same overview service; DOLLARS) ─────────────
  /** Headline KPIs for the last N calendar days: sales, revenue (net sales) and fees in dollars, plus *Cents twins. */
  summary(params: { days?: number; tz?: string } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/analytics/summary', query: params });
  }
  /** Units, revenue (net sales) and fees in dollars, net profit, by platform, with each platform's `pendingDetailsCount`. */
  byPlatform(params: { days?: number; tz?: string } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/analytics/by-platform', query: params });
  }
  /** One zero-filled row per calendar day (in `tz`, default UTC) of units and revenue; `granularity` is always day. */
  timeseries(params: { days?: number; tz?: string } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/analytics/timeseries', query: params });
  }

  // ─── Dashboard composite + extras ────────────────────────────────────
  /** Composite dashboard payload — KPIs, breakdowns, recent activity. */
  dashboard(
    params: {
      range?: '7d' | '30d' | '90d' | '1y' | 'custom';
      startDate?: string;
      endDate?: string;
      labels?: string;
    } = {},
  ) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/analytics/dashboard', query: params });
  }
  /** Today's checklist + 14-day activity streak. */
  today() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/analytics/today' });
  }
  /** Per-item P&L (paginated, sortable). */
  items(
    params: {
      page?: number;
      limit?: number;
      sortBy?: 'salePrice' | 'costOfGoods' | 'netProfit' | 'margin' | 'platform' | 'daysToSell' | 'detectedAt';
      sortOrder?: 'asc' | 'desc';
    } = {},
  ) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/analytics/items', query: params });
  }
  /** Monthly P&L + per-platform breakdown for a calendar year. */
  bookkeeping(params: { year?: number } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/analytics/bookkeeping', query: params });
  }
  /** Platform velocity + margin insight over the last 90 calendar days (in `tz`, default UTC). */
  insightsByPlatform(params: { tz?: string } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/insights/by-platform', query: params });
  }
}

// ─── Accounts / connections ─────────────────────────────────────────────────

export class AccountsResource {
  constructor(private http: HttpClient) {}

  list() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/accounts' });
  }
  /** OAuth-connected API platforms (eBay/Etsy/Shopify/etc.). */
  listConnections() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/connections' });
  }
  create(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/accounts',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  delete(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/accounts/${encodeURIComponent(id)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}

// ─── Automation ─────────────────────────────────────────────────────────────

/** One marketplace account: an API connection (`api`) or a cookie account (`cookie`), by id. */
export interface StoreAccountRef {
  kind: 'api' | 'cookie';
  connectionId: string;
}

export type StoreConnections = GetConnectionStoreResponseData;

export class ConnectionsResource {
  constructor(private http: HttpClient) {}

  /** Revive or initiate connection for a cookie platform. */
  connect(platform: string, body: JsonObject = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/platform-accounts/${encodeURIComponent(platform)}/connect`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Archive every active account row for a platform. */
  disconnect(platform: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/platform-accounts/${encodeURIComponent(platform)}/disconnect`,
      body: {},
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * Set how far back to backfill order history + active listings, and run it now. `days`: null = All time;
   * 0 = None; N = days back. Per platform account: pass `accountId` (else every pending account of the platform
   * gets it). See also channelInventory.getHistoryImport / setHistoryImport.
   */
  setHistoryImportWindow(
    platform: string,
    days: number | null,
    opts: IdempotencyOpts & { accountId?: string } = {},
  ) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/platform-accounts/${encodeURIComponent(platform)}/history-import`,
      body: opts.accountId ? { days, accountId: opts.accountId } : { days },
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * Your stores and which marketplace accounts each may use (STORE-SCOPE-PLAN wave 2): every attachment with its
   * store, platform, whether it is the store's default and whether the account was connected from that store.
   */
  stores(opts: { storefrontId?: string } = {}) {
    return this.http.request<GetConnectionStoreResponse>({ method: 'GET', path: '/v1/connections/stores', storefrontId: opts.storefrontId });
  }
  /** Let a store (`storefrontId`, else the client's / default store) use one of your accounts. */
  attachToStore(account: StoreAccountRef, opts: IdempotencyOpts & { storefrontId?: string } = {}) {
    return this.http.request<CreateConnectionStoreAttachResponse>({
      method: 'POST',
      path: '/v1/connections/stores/attach',
      body: { ...account },
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }
  /** Stop a store using an account; it stays connected for your other stores (`remaining`). */
  detachFromStore(account: StoreAccountRef, opts: IdempotencyOpts & { storefrontId?: string } = {}) {
    return this.http.request<CreateConnectionStoreDetachResponse>({
      method: 'POST',
      path: '/v1/connections/stores/detach',
      body: { ...account },
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }
  /** Let several stores use an account at once. */
  copyToStores(account: StoreAccountRef, storefrontIds: string[], opts: IdempotencyOpts = {}) {
    return this.http.request<CreateConnectionStoreCopyResponse>({
      method: 'POST',
      path: '/v1/connections/stores/copy',
      body: { ...account, storefrontIds },
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Run on-demand healthchecks across cookie accounts. */
  refreshStatus(opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/platform-accounts/refresh-status',
      body: {},
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * Get the OAuth authorize URL for an API-track platform.
   *
   * Most platforms return `{ url }` (for Shopify, Etsy, Amazon and the other
   * marketplaces Crossly connects through Atlas Connections, the URL Atlas
   * returns for this seller). The exceptions:
   *   - bonanza     → `{ url, oneShot: true }` (single-use approval URL)
   *   - woocommerce → `{ url }` but `siteUrl` query param is required
   *   - walmart     → `{ status: 'own_credentials', connectWith, docsUrl, message }`
   *                   (the seller connects their own Seller Center keys; no `url` field)
   *   - an `own_app` marketplace (`marketplaces.list()`) needs `marketplaces.saveOwnApp()` first,
   *     else a 400 `own_app_required`
   *
   * Shopify requires `shop` (mystore.myshopify.com). Amazon accepts `region`
   * (na/eu/fe). WooCommerce requires `siteUrl` (https://mystore.com).
   */
  oauthInitUrl(platform: string, params: { shop?: string; region?: string; siteUrl?: string } = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/oauth/${encodeURIComponent(platform)}/init`,
      query: params,
    });
  }
  /**
   * Connect CardNexus with a personal API key (`cnk_live_…`, minted in
   * CardNexus Settings → API keys with account:read, inventory:read/write,
   * listings:read/write and sales:read/write). Validated live before it is
   * stored; returns `{ connected, accountId, username, sellerCurrency, sellerStatus, mode }`.
   */
  connectCardnexus(apiKey: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/connections/cardnexus/api-key',
      body: { apiKey },
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * Connect Lightspeed X-Series (in-store POS) with a personal token the
   * retailer created in Setup → Personal tokens (Plus plan), plus the store
   * prefix (`mystore` in mystore.retail.lightspeed.app). Returns the store
   * name and the outlet stock will sync with (change it with
   * `sourceSync.setLocation`). R-Series connects through `oauthInitUrl('lightspeed_r')`.
   */
  connectLightspeedX(body: { domainPrefix: string; accessToken: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/connections/lightspeed_x/token',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Disconnect a specific OAuth connection by id. */
  deleteById(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/connections/by-id/${encodeURIComponent(id)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Update per-platform connection preferences (e.g., eBay free-tier respect). */
  updatePreferences(platform: string, body: JsonObject, opts: IdempotencyOpts & { connectionId?: string } = {}) {
    return this.http.request<JsonObject>({
      method: 'PATCH',
      path: `/v1/platforms/${encodeURIComponent(platform)}/preferences`,
      query: opts.connectionId ? { connection_id: opts.connectionId } : undefined,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  // ─── IMAP / email connection management ────────────────────────────────
  /** List IMAP + email-OAuth connections. */
  imapList() {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/connections/email',
    });
  }
  imapCreate(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/connections/email/imap',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  imapUpdate(id: string, body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PATCH',
      path: `/v1/connections/email/imap/${encodeURIComponent(id)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  imapDelete(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/connections/email/imap/${encodeURIComponent(id)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Validate IMAP credentials without persisting. */
  imapTest(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/connections/email/imap/test',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  // ─── Account-level presence + limit metadata ──────────────────────────
  /** Check whether the browser extension is currently online. */
  extensionOnline() {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/connections/extension-online',
    });
  }
  /** eBay free-tier + Etsy fees aggregate. */
  platformLimits(params: { connection_id?: string } = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/platforms/limits',
      query: params,
    });
  }
}

// ─── Personal Access Tokens ─────────────────────────────────────────────────

export class ProfileResource {
  constructor(private http: HttpClient) {}
  /** Identity check — returns the authenticated user + PAT scopes. */
  me() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/me' });
  }
  updateMe(body: { displayName?: string }) {
    return this.http.request<JsonObject>({ method: 'PATCH', path: '/v1/me', body });
  }
}

// ─── Connections (cookie + OAuth + IMAP + per-platform prefs) ───────────────

/** One identity status per account (GET /v1/account/identity-verification). */
export interface AccountIdentityVerification {
  status: 'unverified' | 'requires_input' | 'processing' | 'verified' | 'canceled';
  verified: boolean;
  verifiedAt: string | null;
  verifiedName: string | null;
  ageVerified: boolean;
  /** The next step in words; after a failed try it says why. */
  message: string | null;
  /**
   * requires_input only: the last try failed (an unreadable photo, say) and the person can try again on the same
   * link; it is not a decline. Null otherwise. Only canceled is a decline.
   */
  lastError: { code: string; reason: string | null } | null;
  /** Failed tries of the open check so far. */
  attempts: number;
}

type SessionStatus = 'active' | 'expired' | 'all';
type SessionDevice = 'all' | 'desktop' | 'mobile' | 'tablet' | 'app' | 'unknown';
export class AccountResource {
  /** A store's plan: usage, invoices, plans and upgrade (`opts.storefrontId`; omitted: the default store). */
  readonly billing: AccountBillingResource;

  constructor(private http: HttpClient) {
    this.billing = new AccountBillingResource(http);
  }

  // ── Identity verification (one per account) ───────────────────────────
  /**
   * The account's single identity verification — the status payouts, precious
   * metals, rentals, Vault Markets and the age-restricted checkout all read.
   * Requires `accounts:read` (or `buyer:profile:read` on a buyer token).
   */
  identityVerification() {
    return this.http.request<{ data: AccountIdentityVerification }>({
      method: 'GET',
      path: '/v1/account/identity-verification',
    });
  }
  /**
   * Start the identity check (photo ID + selfie). Returns a Stripe-hosted
   * `url` a PERSON completes, or `alreadyVerified: true`. Requires
   * `accounts:write` (or `buyer:orders:write`).
   */
  startIdentityVerification(body: { returnPath?: string } = {}) {
    return this.http.request<{
      data:
        | { alreadyVerified: true }
        | { alreadyVerified: false; verificationId: string; clientSecret: string | null; url: string | null };
    }>({
      method: 'POST',
      path: '/v1/account/identity-verification/start',
      body,
    });
  }

  // ── Notifications and sign-in (Settings › Account & notifications) ──────
  /**
   * Which notifications reach you: `{ channels: ['email','push','inApp'], groups: [{ id, label, description,
   * events: [{ id, label, description, defaultOn, channels: { email, push, inApp } }] }] }`.
   */
  notificationPreferences() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/account/notification-preferences' });
  }
  /**
   * Turn notifications on or off per event and channel. Pass several changes to flip a whole group at once.
   * Answers with the same view as `notificationPreferences()`. 400 on an unknown event id.
   */
  updateNotificationPreferences(
    body: { changes: Array<{ eventId: string; channel: 'email' | 'push' | 'inApp'; on: boolean }> },
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<JsonObject>({
      method: 'PUT',
      path: '/v1/account/notification-preferences',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** How you sign in, at Atlas: `{ available, provider, linkedProviders, hasPassword, passkeys, twoStep }`. */
  signInIdentity() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/account/sign-in-identity' });
  }

  // ── Deletion lifecycle ─────────────────────────────────────────────────
  /** Get the currently-pending deletion request, if any. */
  deletionStatus() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/account/deletion-status' });
  }
  /**
   * What closing the account will and will not do, before requesting it:
   * live marketplace listings it leaves up (and the listing ids
   * `listings.bulkDelist` would take down), the automations it pauses, the
   * subscriptions it ends at period end, and any blocker.
   */
  closureChecklist() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/account/closure-checklist' });
  }
  /**
   * Schedule account deletion after the grace window. `confirmEmail` (the account's email, typed by the person) is
   * required; 400 `deletion_confirmation_required` without it. 409 if one is already pending.
   */
  requestDeletion(body: { confirmEmail: string; reason?: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/account/request-deletion',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * Confirm again a deletion paused because the account was used after the request (`pausedAt` in
   * deletionStatus). 409 `deletion_not_paused` when there is none.
   */
  reconfirmDeletion(body: { confirmEmail: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/account/reconfirm-deletion',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Cancel the currently-pending account deletion. */
  cancelDeletion(opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/account/cancel-deletion',
      body: {},
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Revoke every browser auth session for this user. */
  logoutAll(opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/account/logout-all',
      body: {},
      idempotencyKey: opts.idempotencyKey,
    });
  }

  // ── Auth sessions ──────────────────────────────────────────────────────
  /** List/search your sessions (Atlas, plus old bridgeable ones as `source:'legacy'`); `from`/`to` YYYY-MM-DD, `limit` ≤100. */
  listSessions(params: { q?: string; status?: SessionStatus; deviceType?: SessionDevice; from?: string; to?: string; page?: number; limit?: number } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/auth/sessions', query: params });
  }
  /** Sign out 1-100 sessions at once; answers `{ signedOut, notFound, failed }`. */
  signOutSessions(sessionIds: string[], opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/auth/sessions/sign-out', body: { sessionIds }, idempotencyKey: opts.idempotencyKey });
  }
  /** Revoke every active browser auth session (mirrors logoutAll). */
  revokeAllSessions(opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: '/v1/auth/sessions',
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Revoke a single browser auth session by id. */
  revokeSession(sessionId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/auth/sessions/${encodeURIComponent(sessionId)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  // ── Billing (per store, spec SC3): `this.billing`, account-billing.ts ──
  /** The plans with their prices, limits and features. Same as `billing.listPlans()`. */
  listPlans() {
    return this.billing.listPlans();
  }
  /** Your OAuth-app listing allowances. Same as `billing.listAppAllowances()`. */
  listAppAllowances() {
    return this.billing.listAppAllowances();
  }

  // ── Crossly Shop selling limit ─────────────────────────────────────────
  /**
   * Your Crossly Shop selling limit: live listings and listed value (US cents), used of limit, per store, the
   * level it comes from and the next step. A Crossly Shop publish that does not fit is refused with HTTP 409
   * `shop_selling_limit_reached`. Requires `listings:read`. Shape: ShopLimitView in @crosslister/shared/shop-limits.
   */
  getShopLimit() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/shop-limits' });
  }
  /**
   * Ask for a higher Crossly Shop limit (at least one of `listings` / `valueCents`). One pending request at a time;
   * approved on the spot for a clean last 90 days and at most twice the current limit, else reviewed by staff.
   * Requires `listings:write`.
   */
  requestShopLimitIncrease(
    body: { listings?: number | null; valueCents?: number | null; reason: string },
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/shop-limits/requests',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Start an upgrade of a store's plan (a Stripe Checkout link; nothing is charged). Same as `billing.upgradePlan()`. */
  upgradePlan(body: UpgradePlanBody, opts: IdempotencyOpts & StoreOpts = {}) {
    return this.billing.upgradePlan(body, opts);
  }
}

// ─── Sourcing (parsed receipts ledger) ─────────────────────────────────────

// TeamResource (and its per-store types) lives in ./team.ts; re-exported here for existing imports.
export { TeamResource } from './team.js';
export type { TeamInviteQuery, TeamMemberQuery, TeamStoreGrantInput } from './team.js';

// Connected apps (third-party OAuth apps with access to this account): split out for the 650-line limit.
export * from './connected-apps.js';
export * from './account-billing.js';
