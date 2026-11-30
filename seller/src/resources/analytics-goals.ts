/**
 * `crossly.analytics.goals`: seller goals over /v1/analytics/goals (analytics-goals). A goal is a target for net
 * profit, net sales, units sold, listings or sell-through per week, month, quarter or year, owned by a store
 * (`opts.storefrontId`, else the client's, else the default store). Reads need `analytics:read`, writes
 * `analytics:write`.
 *
 * Units: `targetValue` and every progress figure are in the metric's unit: integer CENTS for profit and revenue,
 * a count for units_sold and listings_created, a fraction 0-1 for sell_through.
 *
 * Each call names its method and a literal path, and its response type is a single alias (no nested generics):
 * api `v1-parity.test.ts` reads these calls as text to prove every route has an SDK method.
 */
import type { HttpClient, IdempotencyOpts, StoreOpts } from './_shared.js';
import type { DataEnvelope } from '../types.js';

export type GoalMetric = 'profit' | 'revenue' | 'units_sold' | 'listings_created' | 'sell_through';
export type GoalPeriod = 'week' | 'month' | 'quarter' | 'year';
export type GoalStatus = 'ahead' | 'on_pace' | 'behind' | 'achieved' | 'upcoming';

export interface SellerGoal {
  id: string;
  storefrontId: string | null;
  metric: GoalMetric;
  period: GoalPeriod;
  targetValue: number;
  /** YYYY-MM-DD: the goal counts from this date and repeats every period after. */
  startsOn: string;
  /** The IANA zone the periods are cut in. */
  tz: string;
  active: boolean;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GoalProgress {
  goal: SellerGoal;
  window: { from: string; to: string; daysTotal: number; daysElapsed: number };
  actual: number;
  /** Where you should be by now on a straight line through the period. */
  expectedLinear: number;
  /** Where you should be by now on your own day-of-week pattern (last 90 days). */
  expectedWeighted: number;
  projected: number;
  /** actual / target (over 1 when exceeded). */
  progress: number;
  status: GoalStatus;
  weighted: boolean;
}

export interface CreateGoalBody {
  metric: GoalMetric;
  period: GoalPeriod;
  targetValue: number;
  /** YYYY-MM-DD; default today. */
  startsOn?: string;
  /** IANA zone; default UTC. */
  tz?: string;
}

export interface GoalPatch {
  targetValue?: number;
  startsOn?: string;
  /** false pauses the goal, true resumes it. */
  active?: boolean;
}

/** The rollup scope as a query param; nothing for the one-store read (the request stays exactly as before). */
const scopeQuery = (opts: GoalReadOpts): { scope: 'all' } | undefined => (opts.scope === 'all' ? { scope: 'all' } : undefined);

export type GoalList = DataEnvelope<{ rows: SellerGoal[] }>;
export type GoalsProgress = DataEnvelope<{ rows: GoalProgress[]; asOf: string }>;
export type GoalEnvelope = DataEnvelope<SellerGoal>;
export type GoalDeleted = DataEnvelope<{ id: string; deleted: true }>;

/**
 * Which goals a read covers: the store (default: `storefrontId`, else the client's, else the default store), or
 * `scope: 'all'` for every store at once (each goal names its store in `storefrontId`; the account owner's key or
 * an admin teammate's only, else a 403).
 */
export interface GoalReadOpts extends StoreOpts {
  scope?: 'store' | 'all';
}

export class AnalyticsGoalsResource {
  constructor(private http: HttpClient) {}

  /** The store's goals, active first (`scope: 'all'`: every store's). */
  list(opts: GoalReadOpts = {}) {
    return this.http.request<GoalList>({ method: 'GET', path: '/v1/analytics/goals', query: scopeQuery(opts), storefrontId: opts.storefrontId });
  }
  /** Each active goal this period: actual, expected by now, projection and status (`scope: 'all'`: every store's). */
  progress(opts: GoalReadOpts = {}) {
    return this.http.request<GoalsProgress>({ method: 'GET', path: '/v1/analytics/goals/progress', query: scopeQuery(opts), storefrontId: opts.storefrontId });
  }
  /** Set a goal. One active goal per store, metric and period (409 otherwise). */
  create(body: CreateGoalBody, opts: IdempotencyOpts & StoreOpts = {}) {
    return this.http.request<GoalEnvelope>({
      method: 'POST',
      path: '/v1/analytics/goals',
      body,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }
  /** Change the target or start, pause (`active: false`) or resume. */
  update(id: string, patch: GoalPatch, opts: IdempotencyOpts & StoreOpts = {}) {
    return this.http.request<GoalEnvelope>({
      method: 'PATCH',
      path: `/v1/analytics/goals/${encodeURIComponent(id)}`,
      body: patch,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }
  delete(id: string, opts: IdempotencyOpts & StoreOpts = {}) {
    return this.http.request<GoalDeleted>({
      method: 'DELETE',
      path: `/v1/analytics/goals/${encodeURIComponent(id)}`,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }
}
