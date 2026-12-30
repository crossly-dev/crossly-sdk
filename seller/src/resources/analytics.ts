import type { HttpClient, JsonObject } from './_shared.js';
import { AnalyticsBenchmarksResource } from './analytics-benchmarks.js';
import { AnalyticsExperimentsResource, csvQuery } from './analytics-experiments.js';
import { AnalyticsGoalsResource } from './analytics-goals.js';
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
  OffersPayload,
  OverviewPayload,
  PerformanceParams,
  PerformancePayload,
  SegmentDetailPayload,
  SegmentDim,
  SegmentsParams,
  SegmentsPayload,
} from '../types.js';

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
export type AnalyticsOffersResponse = DataEnvelope<OffersPayload>;

/**
 * Seller analytics (`analytics:read`). The overhaul's pages (docs/ANALYTICS-API.md §9) are `overview` ... `offers` and `experiments`,
 * each `{ data: <payload> }` in integer cents and 0-1 rates; `summary` / `byPlatform` / `timeseries` are in major units, as before.
 *
 * Currency: every summed amount is in your STORE currency, named by the response's `currency` (ISO 4217). A sale made
 * in another currency is converted at the exchange rate of its own day; `unconvertedSales` counts the sales a response
 * leaves out because their currency has no exchange rate (normally 0). A per-row `netProfit` (`items`, the dashboard
 * lists) is in the store currency too, with `netProfitCurrency` beside it: it subtracts a label bought in US dollars
 * and a cost entered in the store currency from a price in the marketplace currency.
 */
export class AnalyticsResource {
  /** Listing A/B experiments (`analytics:write` to create, edit, stop, declare or delete). */
  readonly experiments: AnalyticsExperimentsResource;
  /** Seller goals per store with on-pace progress (`analytics:write` to set, change, pause or delete). */
  readonly goals: AnalyticsGoalsResource;
  /** How your numbers compare with similar sellers, and the anonymous-sharing toggle (`analytics:write`). */
  readonly benchmarks: AnalyticsBenchmarksResource;

  constructor(private http: HttpClient) {
    this.experiments = new AnalyticsExperimentsResource(http);
    this.goals = new AnalyticsGoalsResource(http);
    this.benchmarks = new AnalyticsBenchmarksResource(http);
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
  /** Offers sent and received, accept and conversion rates, money from offers, by platform, by who answered and by discount band. */
  offers(params: AnalyticsQueryParams & { platform?: string } = {}) {
    return this.http.request<AnalyticsOffersResponse>({ method: 'GET', path: '/v1/analytics/offers', query: csvQuery(params) });
  }
  // ─── Rolling-window KPIs (same overview service; major units of the store currency) ─────────────
  /**
   * Headline KPIs for the last N calendar days: sales, revenue (net sales) and fees in major units of `currency`
   * (your store currency), plus *Cents twins, `currency` and `unconvertedSales`.
   */
  summary(params: { days?: number; tz?: string } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/analytics/summary', query: params });
  }
  /**
   * Units, revenue (net sales), fees and net profit by platform in major units of `currency` (your store currency),
   * with each platform's `pendingDetailsCount`.
   */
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
  /**
   * Automation impact per workflow over the last `days` (7, 30, 90 or 365; default 30): runs, touches, completed
   * sales attributed by last touch within 7 days (an accepted offer = direct), their revenue and net profit in cents,
   * offers accepted and cost.
   */
  automationImpact(params: { days?: 7 | 30 | 90 | 365 } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/analytics/automation', query: params });
  }
  /** One workflow's automation impact (same metrics) plus a zero-filled daily `series`. */
  automationImpactFor(workflowId: string, params: { days?: 7 | 30 | 90 | 365 } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: `/v1/analytics/automation/${encodeURIComponent(workflowId)}`, query: params });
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
