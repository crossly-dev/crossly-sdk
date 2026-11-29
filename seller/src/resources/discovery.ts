import type { HttpClient, IdempotencyOpts, JsonObject } from './_shared.js';
import { CategoriesResource } from './categories.js';
import type { MetroList, PostalLookup } from './geo-types.js';

/** One eBay for Charity organisation (taxonomy.ebayCharities). */
export interface EbayCharity {
  /** What `overrides.ebay.charityId` takes. */
  charityOrgId: string;
  name: string;
  missionStatement: string | null;
  logoUrl: string | null;
  website: string | null;
  location: string | null;
  registrationId: string | null;
}

export class TaxonomyResource {
  /** Crossly's own canonical categories (search, per-marketplace mapping, item specifics). */
  readonly canonical: CategoriesResource;

  constructor(private http: HttpClient) {
    this.canonical = new CategoriesResource(http);
  }

  /** Top-level categories for a platform (eBay/Etsy live, cookie platforms static). */
  categories(platform: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/taxonomy/${encodeURIComponent(platform)}/categories`,
    });
  }
  /** Children of a node — one level down. */
  children(platform: string, categoryId: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/taxonomy/${encodeURIComponent(platform)}/categories/${encodeURIComponent(categoryId)}/children`,
    });
  }
  /** Item-specific aspects (eBay) / properties (Etsy) / hard-coded enums for a category. */
  aspects(platform: string, categoryId: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/taxonomy/${encodeURIComponent(platform)}/categories/${encodeURIComponent(categoryId)}/aspects`,
    });
  }
  /** Reverse lookup — suggest categories from a keyword. eBay-only today. */
  suggest(platform: string, q: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/taxonomy/${encodeURIComponent(platform)}/suggest`,
      query: { q },
    });
  }
  /**
   * eBay for Charity organisations matching `q` (2+ characters). Send a result's `charityOrgId` as
   * `overrides.ebay.charityId` with `overrides.ebay.donationPercentage` (10-100, steps of 5) on a listing.
   */
  ebayCharities(params: { q: string; limit?: number; marketplace?: 'EBAY_US' | 'EBAY_GB' }) {
    return this.http.request<{ data: EbayCharity[] }>({
      method: 'GET',
      path: '/v1/taxonomy/ebay/charities',
      query: params,
    });
  }
  /** Normalized "what fields do I need to fill?" — inlines the aspect list when categoryId is provided. */
  requiredFields(platform: string, params: { categoryId?: string } = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/taxonomy/${encodeURIComponent(platform)}/required-fields`,
      query: params,
    });
  }
  /** Convenience: walk top → suggested leaf → aspects in one round trip. Useful
   *  for agents that need a complete schema before POSTing a listing. */
  async preflight(platform: string, opts: { categoryId?: string; searchQuery?: string }) {
    let categoryId = opts.categoryId;
    if (!categoryId && opts.searchQuery && platform === 'ebay') {
      const sug = (await this.suggest(platform, opts.searchQuery)) as { suggestions?: Array<{ id: string }> };
      categoryId = sug.suggestions?.[0]?.id;
    }
    return this.requiredFields(platform, { categoryId });
  }
}

// ─── Webhooks ───────────────────────────────────────────────────────────────

/** One country as `GET /v1/reference/countries` describes it. */
export interface ReferenceCountry {
  /** ISO 3166-1 alpha-2, upper case. */
  code: string;
  name: string;
  /** ISO 4217 code of the main currency, upper case. */
  currency: string;
  /** Region shortcuts the country belongs to: EU, EEA, EFTA, UK, NA, LATAM, EUROPE, APAC, MENA, AFRICA, OCEANIA. */
  regions: string[];
  /** False where the country has no postal-code system (HK, AE, …). */
  hasPostal: boolean;
  postalRequired: boolean;
  /** What the postal code is called there ("ZIP code", "Postcode", "Eircode"). */
  postalLabel: string;
  stateRequired: boolean;
  stateLabel: string;
  /** The fixed state/province list, where carriers want one (US, CA, AU, MX, BR, IN, JP). */
  subdivisions?: Array<{ code: string; name: string }>;
  /** True for a destination Crossly cannot deliver to (US sanctions). */
  embargoed: boolean;
}

/** Response of `reference.countries()`. */
export interface ReferenceCountryList {
  data: ReferenceCountry[];
}

export class ReferenceResource {
  constructor(private http: HttpClient) {}
  /** Every country with its address rules — what a delivery address there needs. */
  countries() {
    return this.http.request<ReferenceCountryList>({ method: 'GET', path: '/v1/reference/countries' });
  }
  /**
   * Search US metro areas (Combined / Core-Based Statistical Areas) for a
   * `{ kind: 'metro' }` location rule. CSAs first, at most 20; `q` needs 2+
   * characters. `meta.datasetAvailable` is false when no census data is loaded.
   */
  metros(params: { q: string; limit?: number }) {
    return this.http.request<MetroList>({ method: 'GET', path: '/v1/reference/metros', query: params });
  }
  /** A postal code's canonical shape, validity, state and (US) metro areas, with `metroStatus`. */
  postal(country: string, code: string) {
    return this.http.request<PostalLookup>({
      method: 'GET',
      path: `/v1/reference/postal/${encodeURIComponent(country)}/${encodeURIComponent(code)}`,
    });
  }
  categories() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/categories' });
  }
  brands(params: { search?: string } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/brands', query: params });
  }
  /** Search the eBay-sourced "Style" item-specifics. */
  styles(params: { search?: string; limit?: number; platform?: string } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/styles', query: params });
  }
  /** Search the eBay-sourced "Pattern" item-specifics. */
  patterns(params: { search?: string; limit?: number; platform?: string } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/patterns', query: params });
  }
  /** Search the eBay-sourced "Department" item-specifics. */
  departments(params: { search?: string; limit?: number; platform?: string } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/departments', query: params });
  }
  /** Search the eBay-sourced "Gender" item-specifics. */
  genders(params: { search?: string; limit?: number; platform?: string } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/genders', query: params });
  }
  /** Search the eBay-sourced "Type" item-specifics. */
  types(params: { search?: string; limit?: number; platform?: string } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/types', query: params });
  }
  /** Search the Poshmark + Vestiaire size-system union. */
  sizeSystems(params: { search?: string; limit?: number; platform?: string } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/size-systems', query: params });
  }
}

// ─── AI ─────────────────────────────────────────────────────────────────────

export class TaxResource {
  constructor(private http: HttpClient) {}
  /**
   * Logged trips, newest first, paged (`limit` default 100, clamped to 500; `pagination.total` is the full count).
   * `from` / `to` (YYYY-MM-DD, inclusive, from <= to) narrow it to a period and combine with `year`.
   */
  mileage(params: { year?: number; from?: string; to?: string; page?: number; limit?: number } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/mileage', query: params });
  }
  mileageSummary(params: { year?: number } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/mileage/summary', query: params });
  }

  /**
   * Log a business mileage trip.
   *
   * `date` is ISO YYYY-MM-DD and `miles` is the trip distance — the deduction
   * is computed from the year's IRS rate at read time, so nothing here needs a
   * dollar amount.
   */
  createMileage(
    body: {
      date: string;
      miles: number;
      purpose: string;
      startLocation?: string | null;
      endLocation?: string | null;
      notes?: string | null;
    },
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/mileage',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Amend a logged trip. Every field is optional; omitted ones are untouched. */
  updateMileage(
    id: string,
    body: Partial<{
      date: string;
      miles: number;
      purpose: string;
      startLocation: string | null;
      endLocation: string | null;
      notes: string | null;
    }>,
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<JsonObject>({
      method: 'PATCH',
      path: `/v1/mileage/${encodeURIComponent(id)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Delete a logged trip. Irreversible — it is a tax record, not a draft. */
  deleteMileage(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/mileage/${encodeURIComponent(id)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * Schedule C for a tax year, from the same P&L as `books.get()`: line 1 gross receipts before refunds, line 2
   * refunds, COGS in Part III, completed sales only. `books.get({ year, period })` has it by quarter or month.
   */
  scheduleC(params: { year: number }) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/tax/schedule-c', query: params });
  }
  /**
   * Where Crossly collects sales tax as the marketplace facilitator today (its active Stripe Tax registrations):
   * `{ data: [{ country, state, type, activeFrom, expiresAt }], meta: { jurisdictions, refreshedAt } }`.
   */
  crosslyCollects() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/tax/crossly-collects' });
  }
  /**
   * Sales tax on your Crossly marketplace sales in a window (default: this calendar year): the sales Crossly did
   * NOT collect on, by jurisdiction (`mayOwe` marks the ones you may owe yourself), what Crossly collected, and
   * where it collects today. Disclosure only; check your state's rules.
   */
  salesTax(params: { from?: string; to?: string } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/tax/sales-tax', query: params });
  }
  /** The individual Crossly sales Crossly did not collect sales tax on, newest first. */
  salesTaxNotCollected(params: { from?: string; to?: string; page?: number; limit?: number } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/tax/sales-tax/not-collected', query: params });
  }
  /** One Crossly order's sales-tax status: who collected it, where, and the seller notice. */
  orderSalesTax(orderId: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/orders/${encodeURIComponent(orderId)}/sales-tax`,
    });
  }
}

// ─── Profile ────────────────────────────────────────────────────────────────

export class SavedViewsResource {
  constructor(private http: HttpClient) {}

  list(params: { resource?: string } = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/saved-views',
      query: params,
    });
  }
  create(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/saved-views',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  update(id: string, body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PATCH',
      path: `/v1/saved-views/${encodeURIComponent(id)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  delete(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/saved-views/${encodeURIComponent(id)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}

// ─── Mobile (Expo push tokens) ──────────────────────────────────────────────

export class CompWatchlistsResource {
  constructor(private http: HttpClient) {}

  list() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/comp-watchlists' });
  }
  create(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/comp-watchlists',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  delete(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/comp-watchlists/${encodeURIComponent(id)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  recent(id: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/comp-watchlists/${encodeURIComponent(id)}/recent`,
    });
  }
  scrape(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/comp-watchlists/${encodeURIComponent(id)}/scrape`,
      body: {},
      idempotencyKey: opts.idempotencyKey,
    });
  }
}

// ─── Restock prompts (post-sale OOS → republish banners) ────────────────────

export class MagicResource {
  constructor(private http: HttpClient) {}

  /**
   * Run a Magic List image scan. Accepts either a single `imageUrl`
   * (legacy) or `imageUrls[]` (1-4 photos). The primary photo drives
   * the eBay image search + cross-platform text-fanout; additional
   * photos (a tag/label closeup, a material swatch) feed vision-LLM
   * aspect extraction to fill Size / Brand / Material fields that the
   * eBay match data often can't.
   *
   * `hint` is optional seller-supplied context ("1968 patch"). It is part of
   * the scan cache key and reorders the eBay hits, so it genuinely changes
   * the result rather than just decorating the query — re-scanning the same
   * photo with a different hint is a different scan.
   *
   * `matchMode` is this scan's automated matching (`off` | `auto` | `review_all`): stamped on the run, so
   * `autoMatchRun(runId)` without a mode scores it under this one. Omitted = the remembered default
   * (`getAutoSettings`).
   */
  scan(
    body:
      | { imageUrls: string[]; hint?: string; matchMode?: 'off' | 'auto' | 'review_all' }
      | { imageUrl: string; hint?: string; matchMode?: 'off' | 'auto' | 'review_all' },
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/magic/scan',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Synthesize a draft from confirmed matches on a prior scan run.
   *  `body.note` is a post-scan correction from the seller ("it's the 1968,
   *  not the 1964") — treated as authoritative over both the matched
   *  listings and the scan's own `hint`. */
  synthesize(runId: string, body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/magic/scan/${encodeURIComponent(runId)}/synthesize`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Recent Magic List scans for this seller. */
  recent() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/magic/recent' });
  }
  /** Get a synthesized Magic List draft by id. */
  getDraft(draftId: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/magic/drafts/${encodeURIComponent(draftId)}`,
    });
  }

  // ── Automated matching (drafts only, never publishes; every decision undoable) ──

  /** The seller's REMEMBERED automated-matching mode (the Magic List toggle's last choice): `off` | `auto` |
   *  `review_all` (default). A scan or run may set its own. */
  getAutoSettings() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/magic/auto/settings' });
  }
  setAutoSettings(body: { mode: 'off' | 'auto' | 'review_all' }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PUT',
      path: '/v1/magic/auto/settings',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Score a prior scan run automatically; in `auto` mode a confident match becomes a DRAFT. `mode` overrides, else
   *  the scan's own `matchMode`, else the remembered default. */
  autoMatchRun(runId: string, body: { mode?: 'off' | 'auto' | 'review_all' } = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/magic/auto/runs/${encodeURIComponent(runId)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Scan one item and match it automatically in one call. */
  autoMatchItem(
    body: { imageUrls: string[]; hint?: string; itemRef?: string; mode?: 'auto' | 'review_all' },
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/magic/auto/items',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Every decision round (automated and seller) for a run. */
  listDecisions(runId: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/magic/auto/runs/${encodeURIComponent(runId)}/decisions`,
    });
  }
  /** Record a swipe session: the keys kept AND the ones rejected. */
  recordSwipes(
    runId: string,
    body: { acceptedKeys: string[]; rejectedKeys: string[]; itemRef?: string },
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/magic/auto/runs/${encodeURIComponent(runId)}/swipes`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Undo an automated decision; deletes its draft unless it was already published (409). */
  undoDecision(decisionId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/magic/auto/decisions/${encodeURIComponent(decisionId)}/undo`,
      body: {},
      idempotencyKey: opts.idempotencyKey,
    });
  }
}

// ─── Comp watchlists (sold-comp scrapers) ───────────────────────────────────

export class RestockPromptsResource {
  constructor(private http: HttpClient) {}

  list() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/restock-prompts' });
  }
  /**
   * `{ autoRepublish }` for the store: true only while every account republishes automatically.
   * @deprecated Per account now (spec CN7): `channelInventory.getAccount(accountId)` → `restock.autoRepublish`.
   * Removed next release.
   */
  getSettings() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/restock-prompts/settings' });
  }
  /**
   * Sets autoRepublish on every account of the store.
   * @deprecated Use `channelInventory.setAccount(accountId, { autoRepublish })`. Removed next release.
   */
  updateSettings(body: { autoRepublish: boolean }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PUT',
      path: '/v1/restock-prompts/settings',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  dismiss(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/restock-prompts/${encodeURIComponent(id)}/dismiss`,
      body: {},
      idempotencyKey: opts.idempotencyKey,
    });
  }
  republish(id: string, body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/restock-prompts/${encodeURIComponent(id)}/republish`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}

// ─── Saved views (filter+sort+viewMode presets per resource) ────────────────

export class MobileResource {
  constructor(private http: HttpClient) {}

  /** List registered Expo push tokens for this user (token strings are masked). */
  listPushTokens() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/mobile/push-tokens' });
  }
  /** Register an Expo push token. Upsert by token — re-registering the same device is idempotent. */
  registerPushToken(body: { token: string; platform: 'ios' | 'android' | 'web' }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/mobile/push-token',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Fire a no-op test push to every registered device for this user. */
  pushTest(opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/mobile/push-test',
      body: {},
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Clear ALL registered push tokens for this user. */
  clearPushTokens(opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: '/v1/mobile/push-tokens',
      idempotencyKey: opts.idempotencyKey,
    });
  }
}

// ─── Team (owner-side: invitations + active members) ───────────────────────

export class PatResource {
  constructor(private http: HttpClient) {}

  /** List the canonical scope catalog. */
  scopes() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/pat/scopes' });
  }
  /**
   * List the caller's PATs (preview only — never the full token). Optional: `q` (name or prefix), `scope`,
   * `lastUsed` (7d|30d|90d|never|stale), `status` (active|expired|revoked|all), `page`, `pageSize`.
   */
  list(params: { q?: string; scope?: string; lastUsed?: string; status?: string; page?: number; pageSize?: number } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/pat', query: { ...params } });
  }
  /** Mint a new PAT. The full token is returned ONCE — persist on the client. */
  create(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/pat',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Revoke a PAT by id. */
  delete(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/pat/${encodeURIComponent(id)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}

// ─── Magic List (image-search bootstrap + draft synthesis) ──────────────────
