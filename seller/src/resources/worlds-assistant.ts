import type { HttpClient } from './_shared.js';

// ─── Carnival Studio Assistant ───────────────────────────────────────
//
// The AI helper inside Studio (docs/creator/04 §10), for CI and agents: ask it
// to explain an error, write or change scripts, or build objects; it answers
// with an explanation and a PROPOSED change set (path-based) that is checked
// against your role and linted with the publish rules. Nothing changes until
// you `apply` the changes you accept — they land as one Team Create batch,
// attributed to you via the Assistant, and can be reverted from the activity
// history. The Assistant never publishes, changes prices or touches live data.
//
// Asks on Crossly's model key count against your plan (asks per day, budget
// per month — `status`); asks on your own AI key (Settings → AI) do not.
// Scopes: worlds:read (status), worlds:write (ask, apply).

export type WorldsAssistantMode = 'explain' | 'edit' | 'build';

export type WorldsAssistantPathOp =
  | { t: 'prop' | 'attr'; path?: string; id?: string; key: string; value?: unknown }
  | { t: 'delete'; path?: string; id?: string }
  | { t: 'move'; path?: string; id?: string; parentPath: string; afterPath?: string | null }
  | { t: 'name'; path?: string; id?: string; name: string }
  | { t: 'tags'; path?: string; id?: string; tags: string[] };

export type WorldsAssistantChange =
  | { kind: 'script'; path: string; newSource: string; baseSource?: string; note?: string }
  | { kind: 'insert'; parentPath: string; nodes: Array<Record<string, unknown>>; note?: string }
  | { kind: 'ops'; ops: WorldsAssistantPathOp[]; note?: string };

export interface WorldsAssistantAllowance {
  ok: boolean;
  reason: 'plan' | 'daily' | 'monthly' | null;
  message: string | null;
  requestsPerDay: number;
  remainingToday: number;
  monthlyMicroUsd: number;
  remainingMicroUsd: number;
  resetsAt: string | null;
}

export interface WorldsAssistantStatus {
  configured: boolean;
  ownKey: boolean;
  allowance: WorldsAssistantAllowance;
  models: { build: string; quick: string } | null;
}

export interface WorldsAssistantAsk {
  mode?: WorldsAssistantMode;
  question?: string;
  /** Dotted path of the script in focus, e.g. "ServerScripts.Main". */
  scriptPath?: string;
  /** Its text as you have it (when ahead of the saved place). */
  scriptSource?: string;
  /** An Output line or Problem to explain. */
  error?: string;
  selection?: string[];
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  /** Ground on this project instead of the live co-editing session. */
  project?: Record<string, unknown>;
  /** Use your own AI key even when Crossly's is available. */
  useOwnKey?: boolean;
}

export interface WorldsAssistantProposal {
  explanation: string;
  changes: WorldsAssistantChange[];
  checked: Array<{
    index: number;
    summary: string;
    issues: string[];
    lint: Array<{ path: string; diagnostics: Array<{ rule: string; severity: 'error' | 'warning'; message: string; fix?: string; line: number; column: number }> }>;
    diff?: Array<{ op: ' ' | '+' | '-'; text: string }>;
  }>;
  problems: string[];
  applicable: boolean;
  lintErrors: number;
  model: string;
  keySource: 'crossly' | 'own';
  allowance: WorldsAssistantAllowance | null;
}

export interface WorldsAssistantApplyResult {
  applied: number;
  rejected: Array<{ index: number; reason: string; message: string }>;
  seq: number;
  activityId: string | null;
  duplicate: boolean;
  changes: Array<{ index: number; summary: string; issues: string[] }>;
}

const e = encodeURIComponent;

export class WorldsAssistantResource {
  constructor(private readonly http: HttpClient) {}

  /** Whether the Assistant is configured, whether you have your own AI key, and your plan allowance. */
  status() {
    return this.http.request<{ data: WorldsAssistantStatus }>({ method: 'GET', path: '/v1/worlds/assistant/status' });
  }

  /** Ask: an explanation plus a proposed change set (nothing is applied). */
  ask(experienceId: string, placeId: string, body: WorldsAssistantAsk) {
    return this.http.request<{ data: WorldsAssistantProposal }>({ method: 'POST', path: `/v1/worlds/experiences/${e(experienceId)}/places/${e(placeId)}/assistant`, body });
  }

  /** Apply the changes you accept (from `ask`), re-checked against the place as it is now. `batch` makes a retry safe. */
  apply(experienceId: string, placeId: string, body: { changes: WorldsAssistantChange[]; batch?: string }) {
    return this.http.request<{ data: WorldsAssistantApplyResult }>({ method: 'POST', path: `/v1/worlds/experiences/${e(experienceId)}/places/${e(placeId)}/assistant/apply`, body });
  }
}
