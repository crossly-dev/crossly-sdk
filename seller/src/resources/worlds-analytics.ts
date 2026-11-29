import type { HttpClient } from './_shared.js';
import type {
  CreateWorldExperienceAlertAckResponse,
  GetWorldExperienceAnalyticResponse,
} from '../generated/api-types.js';

// ─── Crossly Carnival analytics + live ops ─────────────────────────────────
//
// The numbers the Hub dashboards show, for dashboards of your own, CI checks
// and agents (docs/creator/08): reports (overview, engagement, retention,
// monetization, funnels, economy, performance, custom), custom-event
// queries, and live ops — remote config (versioned, instant rollback, pushed
// to running servers within seconds), A/B experiments with always-valid
// confidence intervals and guardrail auto-stop, scheduled live events, and
// alerts (Hub inbox + `world.alert` webhook).
// Scopes: worlds:analytics (reports, experiments, alerts), worlds:read
// (config, events, audit), worlds:write (changes; Starter plan or higher).

/** `costs` = what running the experience costs the fleet: CPU-minutes, egress, server/player hours and an estimated $ (P6-6). */
export type WorldsReportName = 'overview' | 'engagement' | 'retention' | 'monetization' | 'funnels' | 'economy' | 'performance' | 'custom' | 'costs';
export interface WorldsReportQuery { from?: string; to?: string; segment?: string; funnel?: string; currency?: string }
export type WorldsConfigValue = null | boolean | number | string | WorldsConfigValue[] | { [k: string]: WorldsConfigValue };
export interface WorldsTargeting { versionIds?: string[]; regions?: string[]; platforms?: Array<'web' | 'godot' | 'app'>; audience?: 'new' | 'returning'; percent?: number }
export interface WorldsConfigRule { id: string; description?: string; when: WorldsTargeting; values: Record<string, WorldsConfigValue> }
export interface WorldsConfig { version: number; values: Record<string, WorldsConfigValue>; rules: WorldsConfigRule[]; updatedAt: string | null; bytes: number }
export interface WorldsConfigVersion { version: number; changedKeys: string[]; note: string; actor: string; createdAt: string; values: Record<string, WorldsConfigValue>; rules: WorldsConfigRule[] }
export interface WorldsVariant { name: string; weight: number; values?: Record<string, WorldsConfigValue> }
export interface WorldsExperimentInput {
  key: string;
  name?: string;
  hypothesis?: string;
  /** 2–5 arms; the first is control. Weights + holdoutPct = 100. */
  variants: WorldsVariant[];
  holdoutPct?: number;
  targeting?: WorldsTargeting;
  /** d1 | d7 | playtime | session_length | revenue_per_player | payer_conversion | bounce | error_sessions | funnel:<name>:<step> | custom:<name> */
  primaryMetric?: string;
  guardrails?: Array<{ metric: string; tolerance?: number }>;
  minDays?: number;
}
export interface WorldsExperiment {
  id: string; key: string; name: string; hypothesis: string; status: 'draft' | 'running' | 'stopped' | 'shipped';
  variants: WorldsVariant[]; holdoutPct: number; targeting: WorldsTargeting; primaryMetric: string; guardrails: Array<{ metric: string; tolerance: number }>;
  minDays: number; startedAt: string | null; stoppedAt: string | null; stopReason: string | null; winner: string | null; verdict: Record<string, unknown> | null;
}
export interface WorldsExperimentResults {
  experiment: WorldsExperiment;
  computedAt: string | null;
  metrics: Array<{
    metric: string; binary: boolean;
    variants: Array<{ variant: string; n: number; mean: number | null; diff?: number; lift?: number | null; ci?: [number, number]; alwaysValidCi?: [number, number]; alwaysValidP?: number }>;
  }>;
  sampleSize: { mde: number; perVariant: number | null };
}
export interface WorldsLiveEventInput { name: string; startsAt: string; endsAt: string; values?: Record<string, WorldsConfigValue>; topic?: string | null }
export interface WorldsLiveEvent { id: string; name: string; startsAt: string; endsAt: string; values: Record<string, unknown>; topic: string | null; status: 'scheduled' | 'live' | 'ended' | 'cancelled' }
export type WorldsAlertKind = 'crash_spike' | 'script_error_spike' | 'retention_drop' | 'revenue_drop' | 'revenue_spike' | 'economy_inflation' | 'experiment_guardrail';
export interface WorldsAlertRule { kind: WorldsAlertKind; enabled: boolean; threshold: number; inbox: boolean; webhook: boolean }
export interface WorldsAlertSettings { quietStart: number | null; quietEnd: number | null; utcOffsetMin: number; rules: WorldsAlertRule[] }
export interface WorldsAlert { id: string; kind: string; severity: string; message: string; data: Record<string, unknown>; firedAt: string; delivered: boolean; suppressed: string | null; acknowledgedAt: string | null }
export interface WorldsAuditEntry { id: string; actor: string; action: string; detail: Record<string, unknown>; at: string }
export interface WorldsCustomQuery { name: string; from?: string; to?: string; agg?: 'count' | 'sum' | 'avg' | 'players'; groupBy?: string; interval?: 'day' | 'hour' }
export interface WorldsCustomQueryResult { range: { from: string; to: string }; name: string; agg: string; interval: string; groupBy: string | null; series: Array<{ at: string; group: string; value: number | null }> }

// Named shapes: the v1 parity scanner reads `request<…>(` with no nested `>` inside.
type Rec = Record<string, unknown>;
type One<T> = { data: T };
type List<T> = { data: T[] };
type ReportOut = GetWorldExperienceAnalyticResponse;
type ConfigOut = One<WorldsConfig>;
type VersionsOut = List<WorldsConfigVersion>;
type ExperimentOut = One<WorldsExperiment>;
type ExperimentsOut = List<WorldsExperiment>;
type ResultsOut = One<WorldsExperimentResults>;
type EventOut = One<WorldsLiveEvent>;
type EventsOut = List<WorldsLiveEvent>;
type AlertsOut = List<WorldsAlert>;
type AlertSettingsOut = One<WorldsAlertSettings>;
type AckOut = CreateWorldExperienceAlertAckResponse;
type QueryOut = One<WorldsCustomQueryResult>;
type AuditOut = { data: WorldsAuditEntry[]; pagination: { limit: number; nextCursor: string | null; hasMore: boolean } };

const e = encodeURIComponent;

export class WorldsAnalyticsResource {
  constructor(private readonly http: HttpClient) {}

  /** One analytics report (aggregates only; breakdowns under 50 players are suppressed). */
  async report(experienceId: string, report: WorldsReportName, query: WorldsReportQuery = {}): Promise<Rec> {
    return (await this.http.request<ReportOut>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/analytics/${e(report)}`, query: query as Record<string, string> })).data;
  }

  /** A custom event over ≤ 31 days: count, sum, avg or players, by day or hour, optionally grouped by a field. */
  async query(experienceId: string, q: WorldsCustomQuery): Promise<WorldsCustomQueryResult> {
    return (await this.http.request<QueryOut>({ method: 'POST', path: `/v1/worlds/experiences/${e(experienceId)}/analytics/query`, body: q })).data;
  }

  async getConfig(experienceId: string): Promise<WorldsConfig> {
    return (await this.http.request<ConfigOut>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/configs` })).data;
  }

  /** Save the whole document; pass baseVersion (the version you loaded) to refuse overwriting a newer save. */
  async putConfig(experienceId: string, doc: { values?: Record<string, WorldsConfigValue>; rules?: WorldsConfigRule[]; baseVersion?: number; note?: string }): Promise<WorldsConfig> {
    return (await this.http.request<ConfigOut>({ method: 'PUT', path: `/v1/worlds/experiences/${e(experienceId)}/configs`, body: doc })).data;
  }

  /** Set and/or remove individual keys. */
  async setConfigValues(experienceId: string, set: Record<string, WorldsConfigValue>, remove: string[] = [], note?: string): Promise<WorldsConfig> {
    return (await this.http.request<ConfigOut>({ method: 'PATCH', path: `/v1/worlds/experiences/${e(experienceId)}/configs/values`, body: { set, remove, ...(note ? { note } : {}) } })).data;
  }

  async configVersions(experienceId: string, limit?: number): Promise<WorldsConfigVersion[]> {
    return (await this.http.request<VersionsOut>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/configs/versions`, query: limit ? { limit: String(limit) } : {} })).data;
  }

  async rollbackConfig(experienceId: string, version: number): Promise<WorldsConfig> {
    return (await this.http.request<ConfigOut>({ method: 'POST', path: `/v1/worlds/experiences/${e(experienceId)}/configs/rollback`, body: { version } })).data;
  }

  async listExperiments(experienceId: string): Promise<WorldsExperiment[]> {
    return (await this.http.request<ExperimentsOut>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/experiments` })).data;
  }

  async createExperiment(experienceId: string, input: WorldsExperimentInput): Promise<WorldsExperiment> {
    return (await this.http.request<ExperimentOut>({ method: 'POST', path: `/v1/worlds/experiences/${e(experienceId)}/experiments`, body: input })).data;
  }

  async experimentResults(experienceId: string, experimentId: string): Promise<WorldsExperimentResults> {
    return (await this.http.request<ResultsOut>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/experiments/${e(experimentId)}` })).data;
  }

  async updateExperiment(experienceId: string, experimentId: string, patch: Partial<Omit<WorldsExperimentInput, 'key'>>): Promise<WorldsExperiment> {
    return (await this.http.request<ExperimentOut>({ method: 'PATCH', path: `/v1/worlds/experiences/${e(experienceId)}/experiments/${e(experimentId)}`, body: patch })).data;
  }

  async startExperiment(experienceId: string, experimentId: string): Promise<WorldsExperiment> {
    return (await this.http.request<ExperimentOut>({ method: 'POST', path: `/v1/worlds/experiences/${e(experienceId)}/experiments/${e(experimentId)}/start`, body: {} })).data;
  }

  async stopExperiment(experienceId: string, experimentId: string, reason?: string): Promise<WorldsExperiment> {
    return (await this.http.request<ExperimentOut>({ method: 'POST', path: `/v1/worlds/experiences/${e(experienceId)}/experiments/${e(experimentId)}/stop`, body: reason ? { reason } : {} })).data;
  }

  /** Ship a variant: its values become the base config for everyone. */
  async shipExperiment(experienceId: string, experimentId: string, variant: string): Promise<WorldsExperiment> {
    return (await this.http.request<ExperimentOut>({ method: 'POST', path: `/v1/worlds/experiences/${e(experienceId)}/experiments/${e(experimentId)}/ship`, body: { variant } })).data;
  }

  async listEvents(experienceId: string, includeEnded = false): Promise<WorldsLiveEvent[]> {
    return (await this.http.request<EventsOut>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/events`, query: includeEnded ? { includeEnded: 'true' } : {} })).data;
  }

  async createEvent(experienceId: string, input: WorldsLiveEventInput): Promise<WorldsLiveEvent> {
    return (await this.http.request<EventOut>({ method: 'POST', path: `/v1/worlds/experiences/${e(experienceId)}/events`, body: input })).data;
  }

  async updateEvent(experienceId: string, eventId: string, patch: Partial<WorldsLiveEventInput>): Promise<WorldsLiveEvent> {
    return (await this.http.request<EventOut>({ method: 'PATCH', path: `/v1/worlds/experiences/${e(experienceId)}/events/${e(eventId)}`, body: patch })).data;
  }

  /** Cancel a scheduled event, or end a live one now. */
  async cancelEvent(experienceId: string, eventId: string): Promise<WorldsLiveEvent> {
    return (await this.http.request<EventOut>({ method: 'POST', path: `/v1/worlds/experiences/${e(experienceId)}/events/${e(eventId)}/cancel`, body: {} })).data;
  }

  async listAlerts(experienceId: string, limit?: number): Promise<WorldsAlert[]> {
    return (await this.http.request<AlertsOut>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/alerts`, query: limit ? { limit: String(limit) } : {} })).data;
  }

  async getAlertSettings(experienceId: string): Promise<WorldsAlertSettings> {
    return (await this.http.request<AlertSettingsOut>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/alerts/settings` })).data;
  }

  async putAlertSettings(experienceId: string, settings: { quietStart?: number | null; quietEnd?: number | null; utcOffsetMin?: number; rules?: Array<Partial<WorldsAlertRule> & { kind: WorldsAlertKind }> }): Promise<WorldsAlertSettings> {
    return (await this.http.request<AlertSettingsOut>({ method: 'PUT', path: `/v1/worlds/experiences/${e(experienceId)}/alerts/settings`, body: settings })).data;
  }

  async acknowledgeAlert(experienceId: string, alertId: string): Promise<{ id: string; acknowledgedAt: string }> {
    return (await this.http.request<AckOut>({ method: 'POST', path: `/v1/worlds/experiences/${e(experienceId)}/alerts/${e(alertId)}/ack`, body: {} })).data;
  }

  /** The live-ops audit log, newest first (cursor-paged). */
  async audit(experienceId: string, opts: { cursor?: string; limit?: number } = {}): Promise<AuditOut> {
    const query: Record<string, string> = {};
    if (opts.cursor) query.cursor = opts.cursor;
    if (opts.limit) query.limit = String(opts.limit);
    return this.http.request<AuditOut>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/audit`, query });
  }
}
