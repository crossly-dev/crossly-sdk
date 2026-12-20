import type { HttpClient, JsonObject, IdempotencyOpts } from './_shared.js';

/** What a guardrail counts per marketplace and day. */
export type GuardrailAction = 'shares' | 'follows' | 'relists' | 'offers' | 'price_changes' | 'likes';

export interface GuardrailQuietHours {
  /** 'HH:MM', 24-hour. */
  start: string;
  end: string;
  /** IANA zone; null = the seller's own. */
  tz?: string | null;
  /** Weekdays the window starts on (0 = Sunday); empty = every day. */
  days?: number[] | null;
}

export interface AutomationGuardrailsInput {
  paused?: boolean;
  /** ISO time the pause lifts by itself; null = until resumed. */
  pausedUntil?: string | null;
  quietHours?: GuardrailQuietHours | null;
  /** The seller's own daily limits: `{ poshmark: { shares: 6000 } }`. A missing action uses the recommended one. */
  platformCaps?: Record<string, Partial<Record<GuardrailAction, number>>>;
  /** Basis points (2500 = 25%); null = off. */
  maxSingleDropBps?: number | null;
  maxDropPer30dBps?: number | null;
  protectedTags?: string[];
  minMarginBps?: number | null;
}

// ─── Automation guardrails ──────────────────────────────────────────────────
//
// The store-wide brakes every automation runs under: a pause switch, quiet hours, daily limits per marketplace and
// action (at the limit a step waits for the next day), and price safety on every automated price change.

export class AutomationGuardrailsResource {
  constructor(private http: HttpClient) {}

  /** The store's guardrails, with `limits` (every daily limit in force) and `pausedNow`. Envelope: `{ data }`. */
  get() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/automation/guardrails' });
  }

  /** Today's counters against each daily limit. Envelope: `{ data: { day, timezone, items } }`. */
  usage() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/automation/guardrails/usage' });
  }

  /** Change only the fields sent. */
  update(body: AutomationGuardrailsInput, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({ method: 'PUT', path: '/v1/automation/guardrails', body, idempotencyKey: opts.idempotencyKey });
  }

  /** Whether labels print automatically. Envelope: `{ data: { enabled, workflowId?, lastPrintedAt?, printedToday } }`. */
  getAutoPrint() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/automation/auto-print' });
  }

  /** Turn auto-print labels on or off (one "Auto-print labels" workflow; never buys a label; each parcel prints once, only with an agent online). */
  setAutoPrint(enabled: boolean, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({ method: 'PUT', path: '/v1/automation/auto-print', body: { enabled }, idempotencyKey: opts.idempotencyKey });
  }

  /** Pause every automation (optionally until an ISO time). */
  pause(body: { until?: string | null } = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/automation/pause', body, idempotencyKey: opts.idempotencyKey });
  }

  /** Lift the pause. */
  resume(opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/automation/resume', body: {}, idempotencyKey: opts.idempotencyKey });
  }
}
