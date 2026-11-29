import type { HttpClient } from './_shared.js';
import type {
  CreateWorldExperiencePlaceTestResponse,
  CreateWorldExperiencePlaceTestResponseData,
  ListWorldExperiencePlaceVersionsItem,
  WorldExperiencePlaceVersionResponse,
} from '../generated/api-types.js';

// ─── Carnival Studio: drafts, publishing, rollout, cloud test ───────
//
// What the web Studio does, for CI and agents (docs/creator/04 §7–§9): save a
// place draft, run the publish checks, walk a publish through its seven
// steps (checks → details → rating → access → money review → moderation →
// rollout), widen or halt a rollout, roll back, and cloud-playtest a draft.
// Same rules as Studio: blocking problems refuse step 1 with the list.
// Scopes: worlds:read, worlds:write, worlds:publish. Writes need a Starter plan.

export interface WorldsStudioProject {
  world: { name: string; maxPlayers?: number; tickRate?: number };
  place: { format: 'crossly-place/1'; services: Record<string, { props?: Record<string, unknown>; children?: unknown[] }> };
  /** Non-Studio project files carried through untouched (a CLI project's src/**). */
  files?: Array<{ path: string; text: string }>;
}

export interface WorldsDraft {
  placeId: string;
  experienceId: string;
  project: WorldsStudioProject;
  revision: number;
  bytes: number;
  updatedAt: string | null;
  source: 'draft' | 'version' | 'empty';
}

export interface WorldsProblem {
  id: string;
  severity: 'error' | 'warning';
  source: 'place' | 'script' | 'budget' | 'commerce' | 'settings';
  message: string;
  fix?: string;
  path?: string;
  rule?: string;
  line?: number;
  column?: number;
}

export interface WorldsChecks {
  problems: WorldsProblem[];
  blocking: number;
  warnings: number;
  budgets: Record<string, number> | null;
  scriptsFingerprint: string;
  sells: boolean;
}

export type WorldsPublishState = 'draft' | 'in_review' | 'rejected' | 'approved' | 'rolling_out' | 'halted' | 'live' | 'cancelled' | 'superseded';
export type WorldsAccess = 'private' | 'friends' | 'unlisted' | 'public';

export interface WorldsPublishDetails {
  name: string;
  description: string;
  genre: string;
  tags: string[];
  maxPlayers: number;
  devices: string[];
  iconUrl: string | null;
  notes: string;
}

/**
 * The rating questionnaire (IARC-aligned, version 2): Everyone, Teen (13+) or
 * Mature (17+). Gore, sexual content, nudity and real-money gambling are refused
 * at any rating. Version-1 answer sets (no `version`) are still accepted and
 * upgraded keeping their old rating.
 */
export interface WorldsRatingAnswers {
  version?: 2;
  violence: 'none' | 'cartoon' | 'realistic' | 'intense' | 'gore';
  blood: 'none' | 'mild' | 'strong';
  fear: 'none' | 'mild' | 'moderate' | 'strong';
  crudeHumour: 'none' | 'mild' | 'moderate' | 'strong';
  language: 'none' | 'mild' | 'strong';
  romance: 'none' | 'mild' | 'strong' | 'sexual';
  nudity?: boolean;
  substances: 'none' | 'references' | 'use';
  simulatedGambling: boolean;
  realMoneyGambling?: boolean;
  userInteraction: boolean;
  purchases: boolean;
  randomItems?: boolean;
}

export interface WorldsPublish {
  id: string;
  experienceId: string;
  placeId: string;
  versionId: string;
  versionNumber: number | null;
  state: WorldsPublishState;
  details: WorldsPublishDetails;
  ratingAnswers: WorldsRatingAnswers | null;
  rating: 'everyone' | 'teen' | 'mature' | null;
  ratingReasons: string[];
  /** Content descriptors (IARC style) shown with the rating on every surface. */
  ratingDescriptors: string[];
  /** Interactive elements (users interact, purchases, random items). */
  ratingNotices: string[];
  /** Answers never publishable (gore, sexual content, nudity, real-money gambling). */
  ratingRefused: string[];
  access: WorldsAccess | null;
  moneyAcknowledged: boolean;
  sells: boolean;
  checks: { blocking: number; warnings: number; problems: WorldsProblem[]; scriptsChanged: boolean };
  lane: 'human' | 'auto' | null;
  slaHours: number | null;
  dueAt: string | null;
  reviewNote: string | null;
  submittedAt: string | null;
  decidedAt: string | null;
  rolloutPercent: number;
  rolloutStartedAt: string | null;
  haltedReason: string | null;
  liveAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WorldsPublishPatch {
  details?: Partial<WorldsPublishDetails>;
  ratingAnswers?: WorldsRatingAnswers;
  access?: WorldsAccess;
  moneyAcknowledged?: boolean;
}

export interface WorldsShopListing {
  id: string;
  title: string;
  price: string;
  priceCents: number | null;
  currency: string;
  imageUrl: string | null;
}


/** A cloud playtest: the private test version it froze and the join for it (named types: the v1 parity scanner reads the request generic). */
export type WorldsCloudTest = CreateWorldExperiencePlaceTestResponseData;
/** The place after a rollback (its current version changed). */
export type WorldsRollback = ListWorldExperiencePlaceVersionsItem;

export class WorldsStudioResource {
  constructor(private readonly http: HttpClient) {}

  /** The Studio draft of a place (or the current version / an empty place when none was saved). */
  draft(id: string, placeId: string) {
    return this.http.request<{ data: WorldsDraft }>({ method: 'GET', path: `/v1/worlds/experiences/${encodeURIComponent(id)}/places/${encodeURIComponent(placeId)}/draft` });
  }

  /** Save a draft. `baseRevision` = the revision you loaded (0 for none); 409 draft_conflict when it moved. */
  saveDraft(id: string, placeId: string, project: WorldsStudioProject, baseRevision: number) {
    return this.http.request<{ data: WorldsDraft }>({ method: 'PUT', path: `/v1/worlds/experiences/${encodeURIComponent(id)}/places/${encodeURIComponent(placeId)}/draft`, body: { project, baseRevision }, timeoutMs: 120_000 });
  }

  /** Run the publish checks on a project without saving anything. */
  checks(id: string, placeId: string, project: WorldsStudioProject) {
    return this.http.request<{ data: WorldsChecks }>({ method: 'POST', path: `/v1/worlds/experiences/${encodeURIComponent(id)}/places/${encodeURIComponent(placeId)}/checks`, body: { project }, timeoutMs: 120_000 });
  }

  /** Cloud playtest of the saved draft on a real fleet server (owner only). */
  cloudTest(id: string, placeId: string) {
    return this.http.request<CreateWorldExperiencePlaceTestResponse>({ method: 'POST', path: `/v1/worlds/experiences/${encodeURIComponent(id)}/places/${encodeURIComponent(placeId)}/test`, body: {} });
  }

  /** Make an earlier reviewed version current again. */
  rollback(id: string, placeId: string, versionId: string) {
    return this.http.request<WorldExperiencePlaceVersionResponse>({ method: 'POST', path: `/v1/worlds/experiences/${encodeURIComponent(id)}/places/${encodeURIComponent(placeId)}/versions/${encodeURIComponent(versionId)}/rollback`, body: {} });
  }

  publishes(id: string, placeId: string) {
    return this.http.request<{ data: WorldsPublish[] }>({ method: 'GET', path: `/v1/worlds/experiences/${encodeURIComponent(id)}/places/${encodeURIComponent(placeId)}/publishes` });
  }

  /** Step 1: checks + freeze a version (the saved draft, or an uploaded `versionId` from CI). */
  startPublish(id: string, placeId: string, input: { versionId?: string; notes?: string } = {}, opts: { idempotencyKey?: string } = {}) {
    return this.http.request<{ data: WorldsPublish }>({ method: 'POST', path: `/v1/worlds/experiences/${encodeURIComponent(id)}/places/${encodeURIComponent(placeId)}/publishes`, body: input, idempotencyKey: opts.idempotencyKey });
  }

  publish(id: string, requestId: string) {
    return this.http.request<{ data: WorldsPublish }>({ method: 'GET', path: `/v1/worlds/experiences/${encodeURIComponent(id)}/publishes/${encodeURIComponent(requestId)}` });
  }

  /** Steps 2–5: details, rating answers, access, money review acknowledgement. */
  updatePublish(id: string, requestId: string, patch: WorldsPublishPatch) {
    return this.http.request<{ data: WorldsPublish }>({ method: 'PATCH', path: `/v1/worlds/experiences/${encodeURIComponent(id)}/publishes/${encodeURIComponent(requestId)}`, body: patch });
  }

  /** Step 6: moderation (a person for first publishes and script changes; automatic otherwise). */
  submitPublish(id: string, requestId: string) {
    return this.http.request<{ data: WorldsPublish }>({ method: 'POST', path: `/v1/worlds/experiences/${encodeURIComponent(id)}/publishes/${encodeURIComponent(requestId)}/submit`, body: {} });
  }

  /** Step 7: serve the approved version to `percent` of new joins (100 = current). */
  rollout(id: string, requestId: string, percent: number) {
    return this.http.request<{ data: WorldsPublish }>({ method: 'POST', path: `/v1/worlds/experiences/${encodeURIComponent(id)}/publishes/${encodeURIComponent(requestId)}/rollout`, body: { percent } });
  }

  haltRollout(id: string, requestId: string, reason?: string) {
    return this.http.request<{ data: WorldsPublish }>({ method: 'POST', path: `/v1/worlds/experiences/${encodeURIComponent(id)}/publishes/${encodeURIComponent(requestId)}/halt`, body: reason ? { reason } : {} });
  }

  cancelPublish(id: string, requestId: string) {
    return this.http.request<{ data: WorldsPublish }>({ method: 'POST', path: `/v1/worlds/experiences/${encodeURIComponent(id)}/publishes/${encodeURIComponent(requestId)}/cancel`, body: {} });
  }

  /** Your live Crossly listings a world can show and sell. */
  shopListings(opts: { q?: string; limit?: number } = {}) {
    return this.http.request<{ data: WorldsShopListing[] }>({ method: 'GET', path: '/v1/worlds/shop-listings', query: opts });
  }
}
