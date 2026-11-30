/**
 * `crossly.hubPrograms`: the Hub's section setup checklists and Analytics → Programs (docs/TRADE-PLATFORM.md §B).
 *
 *   setup(section)              GET /v1/hub/setup/{section}            `storefronts:read`
 *   analytics(program, range)   GET /v1/analytics/programs/{program}   `analytics:read`
 *   capabilities()              GET /v1/hub/capabilities               `storefronts:read`
 *
 * Both read the store `X-Storefront-Id` names (no header = the default store). Money is integer CENTS; rates are
 * 0-1. Each call names its method and a literal path, and its response type is a single alias (no nested
 * generics): api `v1-parity.test.ts` reads these calls as text to prove every route has an SDK method.
 */
import type { HttpClient } from './_shared.js';
import type { DataEnvelope } from '../types.js';

export type HubSetupSection =
  | 'storefront'
  | 'wholesale'
  | 'ads'
  | 'rentals'
  | 'funding'
  | 'world'
  | 'vault'
  | 'discounts'
  | 'drops'
  | 'events'
  | 'market'
  | 'payouts';

export type AnalyticsProgram =
  | 'wholesale'
  | 'ads'
  | 'rentals'
  | 'events'
  | 'drops'
  | 'discounts'
  | 'market'
  | 'world'
  | 'vault'
  | 'team'
  | 'referrals'
  | 'developer-apps'
  | 'live'
  | 'marketing';

export interface HubSetupStep {
  id: string;
  label: string;
  done: boolean;
  /** The Crossly web page that completes the step. */
  href: string;
}

export interface HubSetup {
  section: HubSetupSection;
  steps: HubSetupStep[];
  /** Every step is done. */
  complete: boolean;
}

export type ProgramUnit = 'cents' | 'count' | 'rate' | 'days' | 'ratio';

export interface ProgramKpi {
  id: string;
  label: string;
  /** null = not known. */
  value: number | null;
  unit: ProgramUnit;
  note?: string | null;
}

export interface ProgramAnalytics {
  program: AnalyticsProgram;
  label: string;
  range: { from: string; to: string };
  kpis: ProgramKpi[];
  trend: {
    unit: ProgramUnit;
    series: Array<{ key: string; label: string }>;
    /** One point per UTC day of the range. */
    points: Array<{ day: string; values: Record<string, number> }>;
  };
  breakdown: {
    title: string;
    columns: Array<{ key: string; label: string; kind: ProgramUnit | 'text' | 'date' }>;
    rows: Array<Record<string, string | number | null>>;
  };
  /** Further tables under the breakdown, same shape (vault: units by location, grading by grader). */
  tables?: Array<{
    title: string;
    columns: Array<{ key: string; label: string; kind: ProgramUnit | 'text' | 'date' }>;
    rows: Array<Record<string, string | number | null>>;
  }>;
  notes: string[];
}

export interface ProgramAnalyticsParams {
  /** First UTC day (YYYY-MM-DD), inclusive. Default 29 days before `to`. */
  from?: string;
  /** Last UTC day (YYYY-MM-DD), inclusive. Default today. A range covers at most 366 days. */
  to?: string;
}

/**
 * What is usable in the Hub right now, from real state (never a flag). A surface that is off is hidden in the
 * Crossly apps rather than shown as unavailable.
 */
export interface HubCapabilities {
  funding: {
    /** The funding pool can lend now. */
    live: boolean;
    /** You have a credit line (Draws, Repayments, Statements and Approvals only exist with one). */
    hasLine: boolean;
    /** Why the pool cannot lend; null when live. */
    message: string | null;
    /** Your "notify me when Funding opens" entry, or null. */
    waitlist: { joinedAt: string; requestedAmountCents: number | null } | null;
  };
  staking: {
    /** Deposits into the funding pool are open. */
    live: boolean;
    /** You hold a pool position (always shown, even while deposits are closed). */
    hasPosition: boolean;
    message: string | null;
  };
  /** An advance can be drawn against a wholesale invoice. */
  invoiceAdvance: { live: boolean };
  /** Showroom decor is provisioned. */
  decor: { live: boolean; message: string | null };
}

export type HubCapabilitiesResponse = DataEnvelope<HubCapabilities>;
export type HubSetupResponse = DataEnvelope<HubSetup>;
export type ProgramAnalyticsResponse = DataEnvelope<ProgramAnalytics>;

export class HubProgramsResource {
  constructor(private http: HttpClient) {}

  /** A Hub section's setup checklist: each step, whether it is done and the page that completes it. */
  setup(section: HubSetupSection) {
    return this.http.request<HubSetupResponse>({
      method: 'GET',
      path: `/v1/hub/setup/${encodeURIComponent(section)}`,
    });
  }

  /** What is usable in the Hub right now: funding, pool staking, invoice advances and decor. */
  capabilities() {
    return this.http.request<HubCapabilitiesResponse>({
      method: 'GET',
      path: '/v1/hub/capabilities',
    });
  }

  /** One program's report: KPIs, a daily trend and a breakdown table over the range. */
  analytics(program: AnalyticsProgram, params: ProgramAnalyticsParams = {}) {
    const query: Record<string, string> = {};
    if (params.from) query.from = params.from;
    if (params.to) query.to = params.to;
    return this.http.request<ProgramAnalyticsResponse>({
      method: 'GET',
      path: `/v1/analytics/programs/${encodeURIComponent(program)}`,
      query,
    });
  }
}
