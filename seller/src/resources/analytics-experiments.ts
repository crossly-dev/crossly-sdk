/**
 * `crossly.analytics.experiments`: listing A/B experiments over /v1/analytics/experiments
 * (docs/ANALYTICS-EXPERIMENTS.md). Reads need `analytics:read`, writes `analytics:write`.
 *
 * Also the query helper the analytics and books resources share: list params (labels, platforms, vs, ids) go on
 * the wire as ONE comma-separated value, the grammar the api parses, rather than the repeated `?k=a&k=b` the
 * HTTP client produces for arrays.
 *
 * Each call names its method and a literal path, and its response type is a single alias (no nested generics):
 * api `v1-parity.test.ts` reads these calls as text to prove every route has an SDK method.
 */
import type { HttpClient, IdempotencyOpts } from './_shared.js';
import type {
  AnalyticsPage,
  CreateExperimentInput,
  DataEnvelope,
  ExperimentDetail,
  ExperimentListRow,
} from '../types.js';

/** `params` with every array value joined by commas and empty values dropped. */
export function csvQuery(params: object = {}): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '') continue;
    out[k] = Array.isArray(v) ? v.join(',') : v;
  }
  return out;
}

export interface ExperimentsListParams {
  status?: 'all' | 'running' | 'concluded' | 'draft';
  page?: number;
  /** Rows per page, at most 100. Default 20. */
  size?: number;
}

export interface ExperimentPatch {
  name?: string;
  hypothesis?: string | null;
  notes?: string | null;
  /** ISO 8601, or null to clear. */
  plannedEndAt?: string | null;
}

export interface ExperimentDeclaration {
  /** The winning arm's id; null for no_difference / inconclusive. */
  winnerArmId: string | null;
  conclusion: 'winner' | 'no_difference' | 'inconclusive';
}

export type ExperimentList = DataEnvelope<{ rows: ExperimentListRow[]; page: AnalyticsPage }>;
export type ExperimentEnvelope = DataEnvelope<ExperimentDetail>;
export type ExperimentDeleted = DataEnvelope<{ id: string; deleted: true }>;

export class AnalyticsExperimentsResource {
  constructor(private http: HttpClient) {}

  /** Your experiments, newest first, with status, days running and the current verdict. */
  list(params: ExperimentsListParams = {}) {
    return this.http.request<ExperimentList>({
      method: 'GET',
      path: '/v1/analytics/experiments',
      query: csvQuery(params),
    });
  }
  /** One experiment: arms, per-arm tests against A, guardrails, daily series and a recommendation. */
  get(id: string) {
    return this.http.request<ExperimentEnvelope>({
      method: 'GET',
      path: `/v1/analytics/experiments/${encodeURIComponent(id)}`,
    });
  }
  /** Start one. split: 2-4 live platform listings; sequential: one, before vs after `changeAt`. */
  create(body: CreateExperimentInput, opts: IdempotencyOpts = {}) {
    return this.http.request<ExperimentEnvelope>({
      method: 'POST',
      path: '/v1/analytics/experiments',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Rename, or change the hypothesis, notes or planned end. */
  update(id: string, patch: ExperimentPatch, opts: IdempotencyOpts = {}) {
    return this.http.request<ExperimentEnvelope>({
      method: 'PATCH',
      path: `/v1/analytics/experiments/${encodeURIComponent(id)}`,
      body: patch,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Delete one. The listings are untouched. */
  delete(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<ExperimentDeleted>({
      method: 'DELETE',
      path: `/v1/analytics/experiments/${encodeURIComponent(id)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Stop counting data after now (status stopped). */
  stop(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<ExperimentEnvelope>({
      method: 'POST',
      path: `/v1/analytics/experiments/${encodeURIComponent(id)}/stop`,
      body: {},
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Record the outcome and conclude it. */
  declare(id: string, body: ExperimentDeclaration, opts: IdempotencyOpts = {}) {
    return this.http.request<ExperimentEnvelope>({
      method: 'POST',
      path: `/v1/analytics/experiments/${encodeURIComponent(id)}/declare`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
