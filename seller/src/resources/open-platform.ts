import type { HttpClient } from './_shared.js';
import type { DeveloperAppHealth } from './developer-app-health.js';
import type { CreateDeveloperAppConformanceRunAbortResponse } from '../generated/api-types.js';

// ─── Open platform: app reviews + Creator Rewards ─────────────────────────
//
// docs/creator/09 §3.3, §6.4; roadmap P7-1..P7-3.
//
// DeveloperAppsResource — your OAuth apps' reviews. A third-party app can ask
// other people for `worlds:play` once its realtime client is CERTIFIED (it
// passed a conformance run: report menu, filtered chat, the Policy service,
// rate limits — and ops approved), and for `worlds:publish` / `worlds:monetize`
// once the app is VERIFIED for that scope (domain proof, policies, a
// justification per scope). Until then the scope works for the developer's
// own account only. Scopes: apps:read, apps:write (your own tokens only).
//
// CreatorRewardsResource — the engagement pool: 5% of what Crossly keeps from Crossly Carnival
// purchases each month, split by counted engaged minutes. Scopes: creator:read
// (your report), creator:read or worlds:read (the formula and the months).

export type AppReviewStatus = 'draft' | 'submitted' | 'approved' | 'rejected' | 'revoked';
export type ClientPlatform = 'web' | 'ios' | 'android' | 'windows' | 'macos' | 'linux' | 'godot' | 'xr' | 'console' | 'bot' | 'other';

export interface CertificationEvidence {
  kind: 'report_menu' | 'chat' | 'policy' | 'video' | 'other';
  url: string;
  note?: string;
}

export interface CertificationInput {
  clientName: string;
  platform: ClientPlatform;
  clientVersion: string;
  buildUrl?: string | null;
  sourceUrl?: string | null;
  description?: string;
  evidence?: CertificationEvidence[];
}

export interface ClientCertification {
  id: string;
  appId: string;
  status: AppReviewStatus;
  clientName: string;
  platform: ClientPlatform;
  clientVersion: string;
  buildUrl: string | null;
  sourceUrl: string | null;
  description: string;
  evidence: CertificationEvidence[];
  passedRunId: string | null;
  certifiedVersion: string | null;
  readyToSubmit: boolean;
  blockers: string[];
  lastRun: { id: string; phase: string; finishedAt: string | null } | null;
  submittedAt: string | null;
  reviewedAt: string | null;
  reviewNotes: string | null;
  approvedAt: string | null;
  revokedAt: string | null;
  revokeReason: string | null;
  updatedAt: string;
}

export type ConformanceCheckId =
  | 'handshake' | 'snapshot_acks' | 'input_rate' | 'input_sequence' | 'ping_rate' | 'stats_rate' | 'frame_limits'
  | 'chat_via_platform' | 'chat_rate_limit' | 'reporting_ui' | 'join_backoff' | 'policy_fetch' | 'policy_respected';

export interface ConformanceRun {
  id: string;
  certificationId: string;
  appId: string;
  /** Join THIS experience id from your app (POST /v1/worlds/experiences/{experienceId}/join). */
  experienceId: string;
  placeId: string;
  clientVersion: string;
  phase: 'waiting' | 'movement' | 'chat' | 'report' | 'rejoin' | 'policy' | 'passed' | 'failed' | 'expired' | 'aborted';
  /** What the tester does next. */
  instruction: string;
  serverId: string;
  connections: number;
  expiresAt: string;
  createdAt: string;
  finishedAt: string | null;
  checks: Array<{ id: ConformanceCheckId; status: 'pending' | 'pass' | 'fail'; detail: string; at: string | null }>;
  counters: Record<string, number | string | null>;
}

/** A release of a certified client and its automatic re-certification (N7). */
export interface ClientVersion {
  id: string;
  appId: string;
  clientVersion: string;
  previousVersion: string | null;
  buildUrl: string | null;
  releaseNotes: string;
  status: 'awaiting_run' | 'running' | 'carried' | 'ops_review' | 'approved' | 'rejected' | 'failed' | 'superseded';
  /** auto_same_major | major_version_change | certification_not_standing | run_failed | run_expired */
  rule: string | null;
  ruleText: string | null;
  runId: string | null;
  checks: Record<string, { status: string; detail: string }> | null;
  decidedAt: string | null;
  decisionNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ClientVersionInput {
  clientVersion: string;
  buildUrl?: string | null;
  releaseNotes?: string;
}

export interface VerificationInput {
  domain: string;
  requestedScopes: Array<'worlds:publish' | 'worlds:monetize'>;
  /** Per requested scope: what the app does with it (40+ characters). */
  justifications: Record<string, string>;
  privacyPolicyUrl: string;
  termsUrl: string;
  supportEmail: string;
  demoUrl?: string | null;
}

export interface AppVerification {
  appId: string;
  status: AppReviewStatus;
  domain: string | null;
  /** Add this TXT record on the domain (or `_crossly.<domain>`), then checkDomain(). */
  txtRecord: { name: string[]; value: string };
  domainVerifiedAt: string | null;
  requestedScopes: string[];
  approvedScopes: string[];
  scopeDecisions: Record<string, { decision: 'approved' | 'rejected'; note: string }>;
  justifications: Record<string, string>;
  privacyPolicyUrl: string | null;
  termsUrl: string | null;
  supportEmail: string | null;
  demoUrl: string | null;
  readyToSubmit: boolean;
  blockers: string[];
  submittedAt: string | null;
  reviewedAt: string | null;
  reviewNotes: string | null;
  revokedAt: string | null;
  revokeReason: string | null;
  updatedAt: string;
}

export interface AppReview {
  certification: ClientCertification | null;
  verification: AppVerification | null;
  history: Array<{ id: string; subject: string; action: string; byCrossly: boolean; notes: string | null; metadata: Record<string, unknown>; createdAt: string }>;
}

export class DeveloperAppsResource {
  constructor(private http: HttpClient) {}

  /**
   * The app's API health: request counts (24 h, 7 d), top error codes, a
   * retry-storm flag and the last 50 failed requests (developer-app-health.ts).
   */
  health(appId: string) {
    return this.http.request<{ data: DeveloperAppHealth }>({ method: 'GET', path: `/v1/developer/apps/${encodeURIComponent(appId)}/health` });
  }

  /** Certification, verification and the review history of one app. */
  review(appId: string) {
    return this.http.request<{ data: AppReview }>({ method: 'GET', path: `/v1/developer/apps/${encodeURIComponent(appId)}/review` });
  }

  getCertification(appId: string) {
    return this.http.request<{ data: ClientCertification | null }>({ method: 'GET', path: `/v1/developer/apps/${encodeURIComponent(appId)}/certification` });
  }

  /** Create or edit the Crossly Carnival client application. Changing the client clears the passing run. */
  putCertification(appId: string, input: CertificationInput) {
    return this.http.request<{ data: ClientCertification }>({ method: 'PUT', path: `/v1/developer/apps/${encodeURIComponent(appId)}/certification`, body: input });
  }

  submitCertification(appId: string) {
    return this.http.request<{ data: ClientCertification }>({ method: 'POST', path: `/v1/developer/apps/${encodeURIComponent(appId)}/certification/submit` });
  }

  withdrawCertification(appId: string) {
    return this.http.request<{ data: ClientCertification }>({ method: 'POST', path: `/v1/developer/apps/${encodeURIComponent(appId)}/certification/withdraw` });
  }

  listConformanceRuns(appId: string) {
    return this.http.request<{ data: ConformanceRun[] }>({ method: 'GET', path: `/v1/developer/apps/${encodeURIComponent(appId)}/conformance-runs` });
  }

  /** Start a run; then join `run.experienceId` from your app with its own token and follow `instruction`. */
  startConformanceRun(appId: string) {
    return this.http.request<{ data: ConformanceRun }>({ method: 'POST', path: `/v1/developer/apps/${encodeURIComponent(appId)}/conformance-runs` });
  }

  getConformanceRun(appId: string, runId: string) {
    return this.http.request<{ data: ConformanceRun }>({ method: 'GET', path: `/v1/developer/apps/${encodeURIComponent(appId)}/conformance-runs/${encodeURIComponent(runId)}` });
  }

  abortConformanceRun(appId: string, runId: string) {
    return this.http.request<CreateDeveloperAppConformanceRunAbortResponse>({ method: 'POST', path: `/v1/developer/apps/${encodeURIComponent(appId)}/conformance-runs/${encodeURIComponent(runId)}/abort` });
  }

  listClientVersions(appId: string) {
    return this.http.request<{ data: ClientVersion[] }>({ method: 'GET', path: `/v1/developer/apps/${encodeURIComponent(appId)}/client-versions` });
  }

  /**
   * Register a new release of your certified client: starts its conformance run (join
   * `run.experienceId` from the new build). Same major version + pass = certified automatically.
   */
  registerClientVersion(appId: string, input: ClientVersionInput) {
    return this.http.request<{ data: { version: ClientVersion; run: ConformanceRun } }>({ method: 'POST', path: `/v1/developer/apps/${encodeURIComponent(appId)}/client-versions`, body: input });
  }

  getClientVersion(appId: string, versionId: string) {
    return this.http.request<{ data: ClientVersion }>({ method: 'GET', path: `/v1/developer/apps/${encodeURIComponent(appId)}/client-versions/${encodeURIComponent(versionId)}` });
  }

  /** A new run for a release whose run failed, expired or was aborted. */
  rerunClientVersion(appId: string, versionId: string) {
    return this.http.request<{ data: { version: ClientVersion; run: ConformanceRun } }>({ method: 'POST', path: `/v1/developer/apps/${encodeURIComponent(appId)}/client-versions/${encodeURIComponent(versionId)}/run` });
  }

  getVerification(appId: string) {
    return this.http.request<{ data: AppVerification | null }>({ method: 'GET', path: `/v1/developer/apps/${encodeURIComponent(appId)}/verification` });
  }

  putVerification(appId: string, input: VerificationInput) {
    return this.http.request<{ data: AppVerification }>({ method: 'PUT', path: `/v1/developer/apps/${encodeURIComponent(appId)}/verification`, body: input });
  }

  /** Look up the TXT record now. */
  checkDomain(appId: string) {
    return this.http.request<{ data: AppVerification }>({ method: 'POST', path: `/v1/developer/apps/${encodeURIComponent(appId)}/verification/check-domain` });
  }

  submitVerification(appId: string) {
    return this.http.request<{ data: AppVerification }>({ method: 'POST', path: `/v1/developer/apps/${encodeURIComponent(appId)}/verification/submit` });
  }

  withdrawVerification(appId: string) {
    return this.http.request<{ data: AppVerification }>({ method: 'POST', path: `/v1/developer/apps/${encodeURIComponent(appId)}/verification/withdraw` });
  }
}

export interface CreatorRewardsMonth {
  month: string;
  formulaVersion: number;
  /** Formula v2 weights the month was split by (0 under v1). */
  retentionBonusBps: number;
  newPlayerBonusBps: number;
  termsVersion: number;
  poolShareBps: number;
  worldsNetCents: number;
  crosslyTakeCents: number;
  fundedCents: number;
  carriedInCents: number;
  poolCents: number;
  distributedCents: number;
  carriedOutCents: number;
  countedMinutes: number;
  /** What the pool was split by: Σ counted minutes × weight (= countedMinutes under v1). */
  weightedMinutes: number;
  eligibleExperiences: number;
  exclusions: Record<string, number>;
  calculatedAt: string;
}

export interface CreatorRewardsExperience {
  experienceId: string;
  name: string;
  owner: boolean;
  countedMinutes: number;
  countedPlayers: number;
  retainedPlayers: number;
  newPlayers: number;
  weightedMinutes: number;
  excluded: Record<string, number>;
  eligible: boolean;
  ineligibleReason: string | null;
  amountCents: number;
  poolSharePct: number;
  yourCents: number;
}

export type CreatorRewardsReportMonth = Partial<CreatorRewardsMonth> & { month: string; experiences: CreatorRewardsExperience[]; yourCents: number };

export interface CreatorRewardsFormulaParams {
  version: number;
  retentionBonusBps: number;
  newPlayerBonusBps: number;
}

export interface CreatorRewardsScheduledChange {
  version: number;
  poolShareBps: number;
  formula: CreatorRewardsFormulaParams;
  announcedAt: string;
  effectiveAt: string;
  summary: string;
}

export interface CreatorRewardsFormulaRules extends CreatorRewardsFormulaParams {
  weight: string;
  retained: string;
  newPlayer: string;
  eligibility: string;
}

export interface CreatorRewardsFormula {
  formulaVersion: number;
  formula: CreatorRewardsFormulaRules;
  poolShareBps: number;
  termsVersion: number;
  noticeDays: number;
  scheduled: CreatorRewardsScheduledChange[];
  rules: Record<string, unknown>;
}

/** One posted month on the public reconciliation, checked against the ledger. */
export interface CreatorRewardsReconciledMonth {
  month: string;
  termsVersion: number;
  formula: CreatorRewardsFormulaParams;
  poolShareBps: number;
  crosslyTakeCents: number;
  fundedCents: number;
  carriedInCents: number;
  poolCents: number;
  distributedCents: number;
  /** Σ creator_ledger credits for the month: what was actually paid. */
  paidCents: number;
  carriedOverCents: number;
  eligibleExperiences: number;
  countedMinutes: number;
  weightedMinutes: number;
  calculatedAt: string;
  reconciled: boolean;
  checks: Array<{ name: string; ok: boolean; expected: number; actual: number }>;
}

export interface CreatorRewardsReconciliation {
  generatedAt: string;
  inForce: { termsVersion: number; poolShareBps: number; formula: CreatorRewardsFormulaRules };
  noticeDays: number;
  scheduled: CreatorRewardsScheduledChange[];
  totals: { months: number; fundedCents: number; paidCents: number; carriedOverCents: number; allReconciled: boolean };
  months: CreatorRewardsReconciledMonth[];
}

export class CreatorRewardsResource {
  constructor(private http: HttpClient) {}

  formula() {
    return this.http.request<{ data: CreatorRewardsFormula }>({ method: 'GET', path: '/v1/creator-rewards/formula' });
  }

  months() {
    return this.http.request<{ data: CreatorRewardsMonth[] }>({ method: 'GET', path: '/v1/creator-rewards/months' });
  }

  /** Your months; meta.totalCents is everything the pool has paid you. */
  mine() {
    return this.http.request<{ data: CreatorRewardsReportMonth[]; meta?: { totalCents: number } }>({ method: 'GET', path: '/v1/creator-rewards/me' });
  }

  month(month: string) {
    return this.http.request<{ data: CreatorRewardsReportMonth }>({ method: 'GET', path: `/v1/creator-rewards/me/${encodeURIComponent(month)}` });
  }

  /**
   * The public monthly reconciliation (no auth needed): pool funded, carried in,
   * distributed, paid from the ledger, carried over, formula version + weights,
   * and every check per month; plus the formula in force and scheduled changes.
   */
  reconciliation(params: { limit?: number } = {}) {
    return this.http.request<{ data: CreatorRewardsReconciliation }>({ method: 'GET', path: '/v1/public/creator-rewards/reconciliation', query: params });
  }
}
