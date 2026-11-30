/**
 * The catalogue, monitors, "cheapest anywhere" and Live Shop methods of
 * `BuyerResource` (../buyer.ts), which extends this class. Split out at the
 * seam between the catalogue surface and the sub-resource / checkout half to
 * keep ../buyer.ts under the repo's size cap; every method is still
 * `client.buyer.<method>()`.
 *
 * All of these moved to `@crossly/buyer-sdk` (`catalog`, `monitors`,
 * `liveShop`) and are deprecated here for one release.
 */
import type { HttpClient } from '../_shared.js';
import type {
  Availability,
  CatalogItem,
  CatalogSearchParams,
  FxRates,
  LandedCostQuote,
  ListingDetail,
  ListingShipping,
  Monitor,
  MonitorKind,
  MonitorMatch,
  SellerTrust,
} from './types.js';
import type { AnywhereResult, LockonState, ScanResult, ScanSession, ScanSessionDetail } from './live-shop.js';

export class BuyerCatalogSurface {
  constructor(protected http: HttpClient) {}

  // ── Catalogue ──────────────────────────────────────────────────────
  /**
   * Search the catalogue. Requires `buyer:catalog:read`.
   *
   * `meta.nextCursor` is the next page; absent when the walk is done.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.catalog.search`; removed from this SDK in the next release.
   */
  search(params: CatalogSearchParams = {}) {
    return this.http.request<{ data: CatalogItem[]; meta?: { nextCursor: string | null } }>({
      method: 'GET',
      path: '/v1/buyer/catalog/search',
      query: params as Record<string, unknown>,
    });
  }

  /**
   * Seller at a glance: member since, completed sales, independent rating,
   * typical handling time, dispute rate, trust tier, badges, and `summary` —
   * the plain sentences the shop profile shows. Recorded facts only.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.catalog.sellerTrust`; removed from this SDK in the next release.
   */
  sellerTrust(username: string) {
    return this.http.request<{ data: SellerTrust }>({
      method: 'GET',
      path: `/v1/buyer/sellers/${encodeURIComponent(username)}/trust`,
    });
  }

  /**
   * One listing, in full. Resolves even when sold or delisted.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.catalog.getListing`; removed from this SDK in the next release.
   */
  getListing(slug: string) {
    return this.http.request<ListingDetail>({
      method: 'GET',
      path: `/v1/buyer/catalog/listings/${encodeURIComponent(slug)}`,
    });
  }

  /**
   * Is it buyable, and at what price.
   *
   * The cheapest call in the API, and the one to poll if you are going to
   * poll — one indexed row and an ETag. A monitor is still better.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.catalog.availability`; removed from this SDK in the next release.
   */
  availability(slug: string) {
    return this.http.request<Availability>({
      method: 'GET',
      path: `/v1/buyer/catalog/listings/${encodeURIComponent(slug)}/availability`,
    });
  }

  /**
   * Every shipping service (Standard / Expedited / international) the seller
   * offers to a destination, priced for `quantity`. `zip` is required for a
   * domestic quote. Pass a service `id` as `shippingServiceId` to `buy()`.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.catalog.shipping`; removed from this SDK in the next release.
   */
  shipping(slug: string, params: { zip?: string; country?: string; quantity?: number } = {}) {
    return this.http.request<ListingShipping>({
      method: 'GET',
      path: `/v1/buyer/catalog/listings/${encodeURIComponent(slug)}/shipping`,
      query: params as Record<string, unknown>,
    });
  }

  /**
   * Import duties, taxes and fees to `country` (ISO-2), and whether checkout
   * charges them (DDP) or they are due on delivery (DDU). Throws a 503
   * (`missingEnv`) where landed-cost quoting is not configured.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.catalog.landedCost`; removed from this SDK in the next release.
   */
  landedCost(slug: string, params: { country: string; postalCode?: string; quantity?: number }) {
    return this.http.request<LandedCostQuote>({
      method: 'GET',
      path: `/v1/buyer/listings/${encodeURIComponent(slug)}/landed-cost`,
      query: params as Record<string, unknown>,
    });
  }

  /**
   * Brands, categories and conditions that currently have stock.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.catalog.facets`; removed from this SDK in the next release.
   */
  facets() {
    return this.http.request<{
      brands: { value: string; count: number }[];
      conditions: { value: string; count: number }[];
      categories: { value: string; count: number }[];
    }>({ method: 'GET', path: '/v1/buyer/catalog/facets' });
  }

  /**
   * Display-only exchange rates: units of each currency per 1 USD, from the
   * European Central Bank's daily reference rates. For showing an
   * approximate price ("≈ €42.10") — every charge is in US dollars.
   * Requires `buyer:catalog:read`.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.catalog.fxRates`; removed from this SDK in the next release.
   */
  fxRates() {
    return this.http.request<FxRates>({
      method: 'GET',
      path: '/v1/buyer/catalog/fx',
    });
  }

  // ── Monitors ───────────────────────────────────────────────────────
  /**
   * Your monitors. Requires `buyer:monitors:read`.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.monitors.list`; removed from this SDK in the next release.
   */
  listMonitors() {
    return this.http.request<{ data: Monitor[] }>({
      method: 'GET',
      path: '/v1/buyer/monitors',
    });
  }

  /**
   * Watch a search. Requires `buyer:monitors:write`.
   *
   * Works immediately — there is no review step. Two things worth knowing:
   *
   *   - `webhookSecret` comes back HERE and nowhere else.
   *   - The first sweep SEEDS without notifying. A restock alert created while
   *     the item is in stock has not observed a restock, and a new-listing
   *     monitor would otherwise deliver the entire back catalogue at once.
   *
   * `back_in_stock` must name one listing via `query.slug`.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.monitors.create`; removed from this SDK in the next release.
   */
  createMonitor(input: {
    name: string;
    kind: MonitorKind;
    query?: Record<string, unknown>;
    delivery?: 'webhook' | 'poll';
    webhookUrl?: string;
  }) {
    return this.http.request<Monitor>({
      method: 'POST',
      path: '/v1/buyer/monitors',
      body: input,
    });
  }

  /**
   * What a monitor has matched.
   *
   * The read side of a `poll` monitor, and an audit trail for a `webhook` one
   * — a delivery you missed is not data you lost.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.monitors.matches`; removed from this SDK in the next release.
   */
  monitorMatches(id: string) {
    return this.http.request<{ data: MonitorMatch[] }>({
      method: 'GET',
      path: `/v1/buyer/monitors/${encodeURIComponent(id)}/matches`,
    });
  }

  /**
   * Pause, resume or rename. Resuming clears a delivery-failure pause.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.monitors.update`; removed from this SDK in the next release.
   */
  updateMonitor(id: string, patch: { name?: string; active?: boolean }) {
    return this.http.request<Monitor>({
      method: 'PATCH',
      path: `/v1/buyer/monitors/${encodeURIComponent(id)}`,
      body: patch,
    });
  }

  /**
   * Delete a monitor. Answers 204.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.monitors.delete`; removed from this SDK in the next release.
   */
  deleteMonitor(id: string) {
    return this.http.request<void>({
      method: 'DELETE',
      path: `/v1/buyer/monitors/${encodeURIComponent(id)}`,
    });
  }

  // ── Where is this cheapest, anywhere ───────────────────────────────
  /**
   * Cheapest source for an item — Crossly first, then other retailers.
   *
   * Offsite offers are ranked CHEAPEST-FIRST; commission only ever breaks a
   * sub-$1 tie, and Crossly gets a $1 preference and no more. Check
   * `shippingUnknown` before presenting a total as delivered.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.liveShop.anywhere`; removed from this SDK in the next release.
   */
  anywhere(params: {
    ns: string;
    value: string;
    pagePriceCents?: number;
    currency?: string;
  }) {
    return this.http.request<AnywhereResult>({
      method: 'GET',
      path: '/v1/buyer/anywhere',
      query: params as Record<string, unknown>,
    });
  }

  // ── Live Shop ──────────────────────────────────────────────────────
  /**
   * Identify a held object and get a HUD-ready answer.
   *
   * A decoded BARCODE resolves in ~50ms for nothing. A photo falls back to
   * self-hosted CLIP, then to a vision model (capped per buyer per day).
   * A vision label names the thing; it never drives a price comparison.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.liveShop.identify`; removed from this SDK in the next release.
   */
  identify(input: {
    identifier?: { ns: string; value: string };
    imageBase64?: string;
    pagePriceCents?: number;
    currency?: string;
    sessionId?: string;
    /** Opt out of the one rung that costs money. */
    allowVision?: boolean;
  }) {
    return this.http.request<ScanResult>({
      method: 'POST',
      path: '/v1/buyer/identify',
      body: input,
    });
  }

  /**
   * One-shot scan. Prefer `identify` — it runs the full cost ladder.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.liveShop.scan`; removed from this SDK in the next release.
   */
  scan(input: {
    identifier?: { ns: string; value: string };
    imageBase64?: string;
    pagePriceCents?: number;
    currency?: string;
    sessionId?: string;
  }) {
    return this.http.request<ScanResult>({
      method: 'POST',
      path: '/v1/buyer/scan',
      body: input,
    });
  }

  /**
   * Open a shopping trip. Opening one CLOSES any other live session.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.liveShop.startSession`; removed from this SDK in the next release.
   */
  startScanSession(input: { device?: 'glasses' | 'phone'; label?: string } = {}) {
    return this.http.request<ScanSession>({
      method: 'POST',
      path: '/v1/buyer/scan/sessions',
      body: input,
    });
  }

  /**
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.liveShop.endSession`; removed from this SDK in the next release.
   */
  endScanSession(id: string) {
    return this.http.request<ScanSession>({
      method: 'POST',
      path: `/v1/buyer/scan/sessions/${encodeURIComponent(id)}/end`,
    });
  }

  /**
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.liveShop.listSessions`; removed from this SDK in the next release.
   */
  listScanSessions() {
    return this.http.request<{ data: ScanSession[] }>({
      method: 'GET',
      path: '/v1/buyer/scan/sessions',
    });
  }

  /**
   * One trip and everything it found. Verdicts are as-given, never re-priced.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.liveShop.getSession`; removed from this SDK in the next release.
   */
  getScanSession(id: string) {
    return this.http.request<ScanSessionDetail>({
      method: 'GET',
      path: `/v1/buyer/scan/sessions/${encodeURIComponent(id)}`,
    });
  }

  // ── Lock-on ────────────────────────────────────────────────────────
  /**
   * Lock on to an object the buyer is holding.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.liveShop.startLockon`; removed from this SDK in the next release.
   */
  startLockon(input: { sessionId: string }) {
    return this.http.request<{ id: string; status: string }>({
      method: 'POST',
      path: '/v1/buyer/lockons',
      body: input,
    });
  }

  /**
   * Add what a frame revealed, and get the current best answer.
   *
   * Send only what you LEARNED — a decoded barcode, newly-read OCR text, or a
   * frame when neither settled it. Do NOT post every frame: tracking and
   * decoding are on-device and free, and this endpoint is for evidence, not
   * video. Evidence is ranked, so a late weak reading cannot overwrite a
   * strong early one.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.liveShop.observeLockon`; removed from this SDK in the next release.
   */
  observeLockon(
    id: string,
    input: {
      barcode?: { ns: string; value: string };
      ocrText?: string;
      attributes?: {
        brand?: string;
        model?: string;
        size?: string;
        colour?: string;
        tokens?: string[];
      };
      imageBase64?: string;
      pagePriceCents?: number;
      currency?: string;
    },
  ) {
    return this.http.request<LockonState>({
      method: 'POST',
      path: `/v1/buyer/lockons/${encodeURIComponent(id)}/observe`,
      body: input,
    });
  }

  /**
   * The buyer picked a candidate.
   *
   * Promotes a text match to a CONFIRMED identity — validated against the
   * candidates actually offered, so it cannot be claimed about an arbitrary
   * product.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.liveShop.confirmLockon`; removed from this SDK in the next release.
   */
  confirmLockon(id: string, input: { ns: string; value: string }) {
    return this.http.request<LockonState>({
      method: 'POST',
      path: `/v1/buyer/lockons/${encodeURIComponent(id)}/confirm`,
      body: input,
    });
  }
}
