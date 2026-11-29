import type { HttpClient } from './_shared.js';

// ─── Creator Studio access ────────────────────────────────────────────────
//
// What a seller may author (docs/creator/02 §2) and the experience API keys
// a creator's back-end or CI uses (09 §3.2). Authoring needs a Starter plan
// or higher; a refusal is a 402 whose error code is `plan_required` or
// `creator_limit_reached`, with requiredTier / currentTier / upgradeTier /
// upgradeUrl in `details` — `isCreatorPlanRefusal` reads it.

export interface CreatorLimitUsage {
  /** null = unlimited. */
  limit: number | null;
  used: number;
  /** null = unlimited. */
  remaining: number | null;
}

export type CreatorLimitKey =
  | 'liveItems'
  | 'experiences'
  | 'cardGames'
  | 'collaboratorsPerExperience'
  | 'testServerMinutesPerMonth';

export interface CreatorEntitlements {
  tier: string;
  requiredTier: string;
  canAuthor: boolean;
  /** Below the plan but has creations: they stay live and keep paying out. */
  grandfathered: boolean;
  canReadAndGetPaid: true;
  toolboxPaidAssets: boolean;
  limits: Record<CreatorLimitKey, CreatorLimitUsage>;
  upgradeTier: string | null;
  upgradeUrl: string;
}

export type ExperienceKeyScope =
  | 'worlds:read'
  | 'worlds:write'
  | 'worlds:publish'
  | 'worlds:data'
  | 'worlds:analytics'
  | 'worlds:monetize'
  | 'items:write'
  // A game's own key (narrow to one game with experienceIds: [gameId]).
  | 'worlds:stats:read'
  | 'worlds:versions:publish'
  | 'worlds:badges:write'
  | 'worlds:messaging:publish';

export interface ExperienceKey {
  id: string;
  name: string;
  prefix: string;
  environment: string;
  scopes: string[];
  experienceIds: string[];
  ipAllowlist: string[];
  expiresAt: string | null;
  lastUsedAt: string | null;
  lastUsedIp: string | null;
  rotatedFromId: string | null;
  createdAt: string;
}

export interface IssueExperienceKeyInput {
  name: string;
  scopes: ExperienceKeyScope[];
  /** CIDRs or addresses. "Anywhere" must be explicit: ['0.0.0.0/0', '::/0']. */
  ipAllowlist: string[];
  /** Narrow the key to these experiences; omitted = all of yours. */
  experienceIds?: string[];
  environment?: 'live' | 'test';
  expiresInDays?: number | null;
}

export interface CursorPagination {
  limit: number;
  nextCursor: string | null;
  hasMore: boolean;
}

/** A Creator Studio refusal, as the SDK's error carries it. */
export interface CreatorPlanRefusal {
  code: 'plan_required' | 'creator_limit_reached';
  requiredTier: string | null;
  currentTier: string;
  upgradeTier: string | null;
  upgradeUrl: string;
  limitKey?: CreatorLimitKey;
  limit?: number | null;
  used?: number;
  grandfathered?: boolean;
}

/**
 * Read a Creator Studio refusal off any thrown SDK error (or raw 402 body).
 * Null when the error is something else.
 */
export function isCreatorPlanRefusal(err: unknown): CreatorPlanRefusal | null {
  const e = err as { status?: number; code?: string; details?: unknown; body?: unknown } | null;
  if (!e || typeof e !== 'object') return null;
  const body = (e.body ?? e.details ?? e) as { error?: { code?: string; details?: Record<string, unknown> } };
  const code = body?.error?.code ?? e.code;
  if (code !== 'plan_required' && code !== 'creator_limit_reached') return null;
  const d = (body?.error?.details ?? {}) as Record<string, unknown>;
  return {
    code,
    requiredTier: (d.requiredTier as string | null) ?? null,
    currentTier: String(d.currentTier ?? 'free'),
    upgradeTier: (d.upgradeTier as string | null) ?? null,
    upgradeUrl: String(d.upgradeUrl ?? '/settings/billing'),
    ...(d.limitKey ? { limitKey: d.limitKey as CreatorLimitKey } : {}),
    ...(d.limit !== undefined ? { limit: d.limit as number | null } : {}),
    ...(d.used !== undefined ? { used: d.used as number } : {}),
    ...(d.grandfathered !== undefined ? { grandfathered: Boolean(d.grandfathered) } : {}),
  };
}

export class CreatorEntitlementsResource {
  constructor(private readonly http: HttpClient) {}

  /** Your plan, whether you can author, grandfathering, and every limit with used/remaining. */
  get() {
    return this.http.request<{ data: CreatorEntitlements }>({ method: 'GET', path: '/v1/creator/entitlements' });
  }
}

export class ExperienceKeysResource {
  constructor(private readonly http: HttpClient) {}

  /** Your experience keys, newest first (never the secret). Cursor-paged; `experienceId` = the keys reaching one game. */
  list(params: { cursor?: string; limit?: number; includeRevoked?: boolean; experienceId?: string } = {}) {
    return this.http.request<{ data: ExperienceKey[]; pagination: CursorPagination }>({
      method: 'GET',
      path: '/v1/creator/experience-keys',
      query: {
        ...(params.cursor ? { cursor: params.cursor } : {}),
        ...(params.limit ? { limit: params.limit } : {}),
        ...(params.includeRevoked ? { includeRevoked: 'true' } : {}),
        ...(params.experienceId ? { experienceId: params.experienceId } : {}),
      },
    });
  }

  /** Issue a key. The `token` in the answer is shown ONCE — store it as a secret. */
  issue(input: IssueExperienceKeyInput) {
    return this.http.request<{ data: { key: ExperienceKey; token: string } }>({ method: 'POST', path: '/v1/creator/experience-keys', body: input });
  }

  /** Replace a key; the old one keeps working for `overlapHours` (default 24, 0 = now). */
  rotate(id: string, overlapHours?: number) {
    return this.http.request<{ data: { key: ExperienceKey; token: string; previous: ExperienceKey } }>({
      method: 'POST',
      path: `/v1/creator/experience-keys/${encodeURIComponent(id)}/rotate`,
      body: overlapHours === undefined ? {} : { overlapHours },
    });
  }

  /** Revoke a key now. */
  revoke(id: string) {
    return this.http.request<{ data: ExperienceKey }>({ method: 'DELETE', path: `/v1/creator/experience-keys/${encodeURIComponent(id)}` });
  }
}
