import type { HttpClient } from './_shared.js';
import type { DeleteWorldExperienceBanResponse } from '../generated/api-types.js';

// ─── Crossly Carnival safety: Policy, reports, bans, moderation, appeals ────
//
// docs/creator/07-SAFETY, 09 §4.12–4.13. The Policy the platform enforces for
// your account (the same answer an experience's `Policy.get(player)` reads),
// reporting from your own client, your experience's ban list (by pairwise
// sub — never an account id), its moderation status and the reports about
// it (PII-scrubbed), and appeals of Crossly's actions.
// Scopes: worlds:read, worlds:write. Banning needs a Starter plan; unbanning never does.

export interface WorldsPolicy {
  canChat: boolean;
  /** 'verified' applies inside Mature experiences (17+, ID-verified readers). */
  chatLevel: 'off' | 'strict' | 'standard' | 'verified';
  canUseVoice: boolean;
  canBuy: boolean;
  canBuyPaidRandom: boolean;
  canTrade: boolean;
  canSeeExternalLinks: boolean;
  canSeeAds: boolean;
  canJoinContests: boolean;
  ratingCeiling: 'everyone' | 'teen' | 'mature';
  /** Mature experiences show in discovery / may be joined. */
  canViewMature: boolean;
  canJoinMature: boolean;
  /** What still stands between this account and Mature, in order ([] when eligible). */
  matureSteps: string[];
  /** Parental controls: chat with friends only. */
  chatFriendsOnly: boolean;
  /** Parental controls: Crossly Carnival purchases per calendar month in cents (null = no limit). */
  monthlySpendLimitCents: number | null;
  /** A linked parent's controls apply. */
  parentalControls: boolean;
  region: string;
  ageBand: 'unknown' | 'under13' | '13to17' | 'adult';
  /** Why each false flag is false, in words a player can read. */
  reasons: Partial<Record<'canChat' | 'canUseVoice' | 'canBuy' | 'canBuyPaidRandom' | 'canTrade' | 'canSeeExternalLinks' | 'canSeeAds' | 'canJoinContests' | 'canViewMature' | 'canJoinMature', string>>;
}

export type WorldsReportTarget = 'player' | 'experience' | 'object' | 'chat_line';
export type WorldsReportReason =
  | 'harassment' | 'hate' | 'sexual' | 'grooming' | 'violent_threat' | 'self_harm' | 'scam' | 'cheating' | 'impersonation'
  | 'personal_info' | 'inappropriate_content' | 'ip_infringement' | 'spam' | 'other';

export interface WorldsReportInput {
  targetKind: WorldsReportTarget;
  experienceId: string;
  serverId?: string | null;
  targetSub?: string | null;
  targetInstanceId?: number | null;
  chatLineId?: string | null;
  reason: WorldsReportReason;
  detail?: string;
  source?: 'play' | 'commons';
  context?: { nearbyInstanceIds?: number[]; clientTime?: number; position?: [number, number, number]; chatLineIds?: string[] };
}

export interface WorldsReportChatLine {
  id: string;
  sub: string;
  mine: boolean;
  target: boolean;
  raw: string;
  shown: string;
  at: string;
}

export interface WorldsReport {
  id: string;
  experienceId: string;
  serverId: string | null;
  placeId: string | null;
  versionNumber: number | null;
  targetKind: WorldsReportTarget;
  targetSub: string | null;
  targetInstanceId: number | null;
  chatLineId: string | null;
  reason: WorldsReportReason;
  detail: string;
  source: 'play' | 'commons';
  severe: boolean;
  status: 'open' | 'actioned' | 'dismissed';
  context: { chat?: WorldsReportChatLine[]; line?: WorldsReportChatLine | null; nearbyInstanceIds?: number[]; occupants?: number };
  resolution: Record<string, unknown> | null;
  createdAt: string;
  actionedAt: string | null;
}

export interface WorldsBan {
  sub: string;
  reason: string;
  displayReason: string;
  expiresAt: string | null;
  applyToAlts: boolean;
  issuedBy: 'creator' | 'engine' | 'ops' | 'system';
  createdAt: string;
}

export interface WorldsBanInput {
  sub: string;
  /** Seconds (60 … 10 years); null or 'permanent' = permanent. */
  duration?: number | 'permanent' | null;
  reason: string;
  displayReason?: string;
  /** Ask Crossly to carry the ban to this player's linked accounts (you never learn which). */
  applyToAlts?: boolean;
}

export interface WorldsEnforcementAction {
  id: string;
  action: string;
  scope: 'experience' | 'platform';
  reason: string;
  displayReason: string | null;
  rule: string | null;
  issuerKind: string;
  expiresAt: string | null;
  liftedAt: string | null;
  createdAt: string;
}

export interface WorldsModeration {
  experienceId: string;
  moderationState: 'ok' | 'unlisted' | 'taken_down';
  moderationReason: string | null;
  moderationAt: string | null;
  rating: string;
  latestReview: { requestId: string; state: string; lane: string | null; reviewNote: string | null; decidedAt: string | null } | null;
  scan: { verdict: 'clean' | 'flagged' | 'rejected'; findings: Array<{ rule: string; severity: string; path: string; line: number; column: number; message: string }>; assetFindings: Array<{ path: string; reason: string }> } | null;
  strikes: Array<{ id: string; policyCode: string; note: string; createdAt: string; expiresAt: string; active: boolean }>;
  trustedLane: { trusted: boolean; missing: string[] };
  openReports: number;
  activeBans: number;
  actions: WorldsEnforcementAction[];
}

/** What an appeal is about: Crossly's action, a moderation hold, a version rejected at review, a blocked asset. */
export type WorldsAppealKind = 'action' | 'game' | 'version' | 'asset';

export interface WorldsAppeal {
  id: string;
  kind: WorldsAppealKind;
  /** Set for kind 'action'. */
  actionId: string | null;
  experienceId: string | null;
  /** game: the game id · version: the publish request id · asset: the sha256. */
  targetRef: string | null;
  status: 'open' | 'upheld' | 'overturned';
  /** The reason, in the creator's words. */
  statement: string;
  /** Evidence links (https), at most 5. */
  evidence: string[];
  decisionNote: string | null;
  createdAt: string;
  decidedAt: string | null;
}

/** A moderation decision on your game you may appeal (or already did). */
export interface WorldsAppealTarget {
  kind: WorldsAppealKind;
  /** Pass back as targetId: action id, game id, publish request id or sha256. */
  targetId: string;
  title: string;
  detail: string;
  decidedAt: string;
  appealableUntil: string;
  appeal: WorldsAppeal | null;
}

export interface WorldsGameAppeals {
  targets: WorldsAppealTarget[];
  appeals: WorldsAppeal[];
}

export interface WorldsGameAppealInput {
  kind: WorldsAppealKind;
  targetId: string;
  /** 20-4000 characters. */
  reason: string;
  /** Up to 5 https links. */
  evidence?: string[];
}

export interface WorldsCursorPage<T> {
  data: T[];
  pagination: { limit: number; nextCursor: string | null; hasMore: boolean };
}

/** Page aliases (one generic level per request call: the v1-parity scanner reads `request<…>({` as text). */
export type WorldsReportPage = WorldsCursorPage<WorldsReport>;
export type WorldsAppealPage = WorldsCursorPage<WorldsAppeal>;
export type WorldsBanPage = WorldsCursorPage<WorldsBan>;

export class WorldsSafetyResource {
  constructor(private readonly http: HttpClient) {}

  /** What this account may do in experiences here (chat level, purchases, paid random items, trading, links, ads, contests, rating). */
  policy() {
    return this.http.request<{ data: WorldsPolicy }>({ method: 'GET', path: '/v1/worlds/policy/me' });
  }

  /** Report a player, the experience, an object or a chat line. Crossly attaches its own evidence. */
  report(input: WorldsReportInput) {
    return this.http.request<{ data: WorldsReport }>({ method: 'POST', path: '/v1/worlds/reports', body: input });
  }

  /** Moderation status of your experience. */
  moderation(experienceId: string) {
    return this.http.request<{ data: WorldsModeration }>({ method: 'GET', path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/moderation` });
  }

  /** Reports about your experience (PII-scrubbed), newest first. */
  reports(experienceId: string, params: { cursor?: string; limit?: number } = {}) {
    return this.http.request<WorldsReportPage>({ method: 'GET', path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/moderation/reports`, query: params });
  }

  /** Appeal Crossly's action on your experience (takedown, unlist, strike) within 6 months (183 days). */
  appeal(experienceId: string, actionId: string, statement: string) {
    return this.http.request<{ data: WorldsAppeal }>({ method: 'POST', path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/moderation/appeals`, body: { actionId, statement } });
  }

  /** What you can appeal on your game (actions, a hold, rejected versions, blocked assets) and every appeal of it. */
  gameAppeals(experienceId: string) {
    return this.http.request<{ data: WorldsGameAppeals }>({ method: 'GET', path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/moderation/appeals` });
  }

  /** Appeal one moderation decision on your game with a reason and optional evidence links; a different reviewer answers. */
  fileGameAppeal(experienceId: string, input: WorldsGameAppealInput) {
    return this.http.request<{ data: WorldsAppeal }>({ method: 'POST', path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/moderation/appeals`, body: input });
  }

  /** Your appeals and their decisions. */
  appeals() {
    return this.http.request<WorldsAppealPage>({ method: 'GET', path: '/v1/worlds/appeals' });
  }

  /** Live bans on your experience, oldest first. */
  bans(experienceId: string, params: { cursor?: string; limit?: number } = {}) {
    return this.http.request<WorldsBanPage>({ method: 'GET', path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/bans`, query: params });
  }

  /** Ban a player (by sub). Enforced at join and on every running server. */
  ban(experienceId: string, input: WorldsBanInput) {
    return this.http.request<{ data: WorldsBan }>({ method: 'POST', path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/bans`, body: input });
  }

  /** The live ban on one player (404 when none). */
  getBan(experienceId: string, sub: string) {
    return this.http.request<{ data: WorldsBan }>({ method: 'GET', path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/bans/${encodeURIComponent(sub)}` });
  }

  /** Lift your experience's ban on a player. */
  unban(experienceId: string, sub: string) {
    return this.http.request<DeleteWorldExperienceBanResponse>({ method: 'DELETE', path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/bans/${encodeURIComponent(sub)}` });
  }
}
