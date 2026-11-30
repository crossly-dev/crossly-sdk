/**
 * `crossly.analytics.benchmarks`: how your numbers compare with similar sellers (/v1/analytics/benchmarks).
 *
 * Similar sellers = the same marketplace, top-level category and size band (completed sales in the last 90 days:
 * under 10, 10-49, 50-199, 200+). Four measures over the last 90 days: sell-through (listings first listed 90-180
 * days ago that sold within 90 days), median days to sell, take rate (fees / net sales) and average offer discount
 * (1 - accepted offer / ask). Rates are fractions 0-1, days a number of days. A cohort under 20 sellers is hidden
 * (`peers: null`, no percentile). Refreshed nightly.
 *
 * Sharing is on by default; turn it off with `setSharing(false)` (your numbers leave every cohort and you see no
 * benchmarks). Reads need `analytics:read`, the toggle `analytics:write`.
 *
 * Each call names its method and a literal path, and its response type is a single alias (no nested generics):
 * api `v1-parity.test.ts` reads these calls as text to prove every route has an SDK method.
 */
import type { HttpClient, IdempotencyOpts } from './_shared.js';
import type { DataEnvelope } from '../types.js';

export type BenchmarkMetricId = 'sellThrough90d' | 'medianDaysToSell' | 'takeRate' | 'offerDiscount';
export type SellerSizeBand = 'starter' | 'growing' | 'established' | 'power';
export type PeerStanding = 'top' | 'above' | 'below' | 'bottom';

export interface BenchmarkMetric {
  value: number;
  n: number;
  peers: { p25: number; p50: number; p75: number; sellers: number } | null;
  /** 0-100: the share of similar sellers you do better than (already the right way round for days and fees). */
  betterThanPct: number | null;
  standing: PeerStanding | null;
}

export interface BenchmarkGroup {
  /** A platform id, or `*` for every platform. */
  platform: string;
  /** A top-level category, or `*` for every category. */
  category: string;
  metrics: Partial<Record<BenchmarkMetricId, BenchmarkMetric>>;
}

export interface BenchmarksPayload {
  sharing: boolean;
  computedAt: string | null;
  sizeBand: SellerSizeBand | null;
  minSellers: number;
  windowDays: number;
  overall: BenchmarkGroup | null;
  byPlatform: BenchmarkGroup[];
  byCategory: BenchmarkGroup[];
}

export interface BenchmarkSharing {
  sharing: boolean;
  updatedAt: string | null;
}

export type AnalyticsBenchmarksResponse = DataEnvelope<BenchmarksPayload>;
export type AnalyticsBenchmarkSharingResponse = DataEnvelope<BenchmarkSharing>;

export class AnalyticsBenchmarksResource {
  constructor(private http: HttpClient) {}

  /** Your value, the cohort's p25 / p50 / p75 and your percentile per measure: overall, per marketplace, per category. */
  get() {
    return this.http.request<AnalyticsBenchmarksResponse>({ method: 'GET', path: '/v1/analytics/benchmarks' });
  }
  /** Whether your numbers are shared, anonymously, in the benchmarks. */
  sharing() {
    return this.http.request<AnalyticsBenchmarkSharingResponse>({ method: 'GET', path: '/v1/analytics/benchmarks/sharing' });
  }
  /** Turn sharing on or off (`analytics:write`). */
  setSharing(sharing: boolean, opts: IdempotencyOpts = {}) {
    return this.http.request<AnalyticsBenchmarkSharingResponse>({
      method: 'PUT',
      path: '/v1/analytics/benchmarks/sharing',
      body: { sharing },
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
