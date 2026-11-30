import type { HttpClient, IdempotencyOpts } from './_shared.js';

// ─── Sharing schedules ──────────────────────────────────────────────────────
//
// Automation › Sharing: closet shares, party shares and bumps on a schedule, per marketplace. Each schedule compiles
// to a managed workflow (tag managed_by=sharing): the workflow endpoints can turn it on or off, but only these
// endpoints change or delete it. The store's automation guardrails (daily caps, quiet hours, pause) apply on top.

export type SharingAction = 'share' | 'bump';
export type SharingSource = 'closet' | 'party';
export type SharingOrder = 'top_down' | 'bottom_up' | 'random' | 'price_low_high' | 'price_high_low';
export type SharingPace = 'gentle' | 'steady' | 'brisk' | 'fast';

export interface SharingConfig {
  action: SharingAction;
  source: SharingSource;
  /** Poshmark party (event) ids, with source 'party'. */
  partyIds: string[];
  order: SharingOrder;
  pace: SharingPace;
  /** Listings per round, 1-500. */
  perRunCap: number;
  /** Listings per day across the rounds (1-6000); null = rounds × perRunCap. */
  dailyCap: number | null;
  /** 'HH:MM' 24-hour, same day, in `timezone`. */
  window: { start: string; end: string };
  /** Weekdays, 0 = Sunday. */
  days: number[];
  /** 1-12, spread over the window on 15-minute slots. */
  roundsPerDay: number;
  timezone: string;
  filters: { priceMinCents?: number | null; priceMaxCents?: number | null; minAgeDays?: number | null; maxAgeDays?: number | null; category?: string | null };
  followBack: boolean;
  returnShare: boolean;
}

export interface SharingScheduleInput extends Partial<SharingConfig> {
  platform: string;
  name?: string;
  /** Default true. */
  enabled?: boolean;
}

export type SharingSchedulePatch = Partial<SharingConfig> & { name?: string; enabled?: boolean };

export interface SharingSchedule {
  id: string;
  name: string;
  platform: string;
  platformName: string;
  config: SharingConfig;
  summary: string;
  roundTimes: string[];
  perRound: number;
  enabled: boolean;
  pausedReason: string | null;
  workflowId: string;
  lastRunAt: string | null;
  lastRunStatus: string | null;
  nextRunAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SharingPlatformOption {
  platform: string;
  name: string;
  actions: SharingAction[];
  parties: boolean;
  followBack: boolean;
  returnShare: boolean;
}

const BASE = '/v1/automation/sharing-schedules';
const enc = encodeURIComponent;

export class SharingSchedulesResource {
  constructor(private http: HttpClient) {}

  /** What each marketplace supports on a schedule. Envelope: `{ data }`. */
  options() {
    return this.http.request<{ data: SharingPlatformOption[] }>({ method: 'GET', path: `${BASE}/options` });
  }

  list() {
    return this.http.request<{ data: SharingSchedule[] }>({ method: 'GET', path: BASE });
  }

  get(id: string) {
    return this.http.request<{ data: SharingSchedule }>({ method: 'GET', path: `${BASE}/${enc(id)}` });
  }

  /** Unsent settings default (3 rounds 09:00-21:00 every day, 100 a round, random, steady). */
  create(body: SharingScheduleInput, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: SharingSchedule }>({ method: 'POST', path: BASE, body, idempotencyKey: opts.idempotencyKey });
  }

  /** Any setting, or `{ enabled }` alone to pause / resume. */
  update(id: string, body: SharingSchedulePatch, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: SharingSchedule }>({ method: 'PATCH', path: `${BASE}/${enc(id)}`, body, idempotencyKey: opts.idempotencyKey });
  }

  delete(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: { id: string; deleted: true } }>({ method: 'DELETE', path: `${BASE}/${enc(id)}`, idempotencyKey: opts.idempotencyKey });
  }

  /** Share now: one round right away. */
  runNow(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: { id: string; runId: string } }>({ method: 'POST', path: `${BASE}/${enc(id)}/run`, body: {}, idempotencyKey: opts.idempotencyKey });
  }
}
