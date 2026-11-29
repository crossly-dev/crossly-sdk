import type { HttpClient } from './_shared.js';
import type {
  CreateWorldGamePackageRestoreResponse,
  DeleteSpatialSceneGrantResponse,
  DeleteWorldExperienceResponse,
  DeleteWorldGamePackageResponse,
  GetWorldExperienceChatSettingResponse,
  UpdateWorldExperiencePlaceVersionNoteResponse,
  WorldExperienceResponse,
} from '../generated/api-types.js';

// ─── Carnival Studio: your games (docs/creator/13-CARNIVAL-STUDIO.md) ─────
//
// One list over both engines (3D worlds = experiences, Classic = world-kit packages, id `classic-<uuid>`), a
// game's summary, who can play it, playtesters, chat settings, restore and delete (a tombstone restorable for
// 30 days). Shapes: @crosslister/shared/carnival CarnivalGame. Reads need worlds:read.

export type CarnivalEngine = 'world' | 'classic';
export type CarnivalGameStatus = 'draft' | 'in_review' | 'changes_requested' | 'public' | 'unlisted' | 'friends' | 'private' | 'archived' | 'deleted';
export type CarnivalVisibility = 'private' | 'friends' | 'unlisted' | 'public';

export interface CarnivalGame {
  id: string;
  engine: CarnivalEngine;
  name: string;
  status: CarnivalGameStatus;
  genre: string | null;
  template: string | null;
  thumbnailUrl: string | null;
  playersNow: number | null;
  role: string;
  updatedAt: string;
  createdAt: string;
  flags: { openReports: number; changesRequested: boolean; moderation: 'ok' | 'unlisted' | 'taken_down' };
  /** Your earned revenue from the game, USD cents (creator ledger, cash rail); null for a Classic game. */
  revenueCents?: number | null;
}

export interface CarnivalGamesQuery {
  q?: string;
  status?: CarnivalGameStatus | 'all' | 'active';
  engine?: CarnivalEngine | 'all';
  genre?: string;
  /** 3D worlds started from this template. */
  template?: string;
  owner?: 'all' | 'mine' | 'shared';
  flag?: 'reports' | 'all';
  sort?: 'updated' | 'players' | 'revenue' | 'name' | 'created';
}

export type CarnivalGameSummary = Record<string, unknown> & {
  id: string; engine: CarnivalEngine; name: string; status: CarnivalGameStatus; tabs: string[]; restorableUntil: string | null;
};

export interface Playtester { userId: string; handle: string | null; displayName: string | null; addedAt: string }
export interface ChatSettings { textChat: boolean; filter: 'standard' | 'strict' }
export interface GameDeleted { deletedAt: string; restorableUntil: string; [k: string]: unknown }

export type GameTransferStatus = 'pending' | 'accepted' | 'declined' | 'cancelled' | 'expired';
export interface GameTransferParty { userId: string; handle: string | null; displayName: string | null }
/** An ownership transfer request (1175). Shapes: @crosslister/shared/carnival CarnivalTransferRequest. */
export interface GameTransferRequest {
  id: string;
  experienceId: string;
  gameName: string;
  direction: 'incoming' | 'outgoing';
  from: GameTransferParty;
  to: GameTransferParty;
  status: GameTransferStatus;
  note: string;
  createdAt: string;
  expiresAt: string;
  decidedAt: string | null;
  actions: Array<'accept' | 'decline' | 'cancel'>;
}

/** One row of a game's Assets used. */
export interface CarnivalGameAssetUsed {
  kind: 'mesh' | 'sound' | 'image' | 'script' | 'toolbox' | 'file';
  key: string;
  name: string;
  path: string | null;
  bytes: number | null;
  detail: string | null;
  places: string[];
}

export interface CarnivalGameAssetsUsed {
  engine: 'world' | 'classic';
  versions: Array<{ place: string; version: string }>;
  items: CarnivalGameAssetUsed[];
}

/** One language of a game (shared carnival/localization.ts). `name` / `description` null = not translated. */
export interface CarnivalLocaleEntry {
  name: string | null;
  description: string | null;
  strings: Record<string, string>;
}

export interface CarnivalLocalization {
  sourceLocale: 'en';
  source: { name: string; description: string };
  locales: Record<string, CarnivalLocaleEntry>;
  updatedAt: string | null;
  coverage: Array<{ locale: string; done: number; total: number; missing: string[] }>;
}

export interface CarnivalLocalizationImport {
  issues: Array<{ line: number; column?: string; message: string; severity: 'error' | 'warning' }>;
  locales: string[];
  saved: boolean;
  localization: CarnivalLocalization;
}

/** Crew-only and country limits on a 3D world. */
export interface CarnivalAccessLimits {
  crewId: string | null;
  countryMode: 'all' | 'allow' | 'block';
  countries: string[];
  ownerCrew: { id: string; name: string } | null;
}

export interface CarnivalShowcaseListing { id: string; title: string; price: string; imageUrl: string | null; href: string }

export interface CarnivalMaturity {
  questions: Array<{ key: string; label: string; group: string; choices?: Array<{ value: string; label: string }> }>;
  answers: Record<string, unknown> | null;
  published: { rating: string; descriptors: string[] };
  pending: { rating: string | null; descriptors: string[] } | null;
}

const e = encodeURIComponent;

export class WorldsGamesResource {
  constructor(private readonly http: HttpClient) {}

  /** Every game you own or collaborate on, both engines, filtered and sorted. */
  mine(q: CarnivalGamesQuery = {}) {
    return this.http.request<{ data: CarnivalGame[] }>({ method: 'GET', path: '/v1/worlds/games/mine', query: { ...q } });
  }

  /** A game's summary: status, timeline, the sub-pages you may open, health, next steps. */
  get(gameId: string) {
    return this.http.request<{ data: CarnivalGameSummary }>({ method: 'GET', path: `/v1/worlds/games/mine/${e(gameId)}` });
  }

  /** Everything a game's published build ships: models, sounds, images, scripts, Toolbox assets, other files. */
  assetsUsed(gameId: string) {
    return this.http.request<{ data: CarnivalGameAssetsUsed }>({ method: 'GET', path: `/v1/worlds/games/mine/${e(gameId)}/assets-used` });
  }

  /** Who can play a 3D world: public and unlisted need a publish a person reviewed. */
  setAccess(experienceId: string, visibility: CarnivalVisibility) {
    return this.http.request<WorldExperienceResponse>({ method: 'POST', path: `/v1/worlds/experiences/${e(experienceId)}/access`, body: { visibility } });
  }

  playtesters(experienceId: string) {
    return this.http.request<{ data: Playtester[] }>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/playtesters` });
  }

  /** Let a person join while the game is private (max 200). */
  addPlaytester(experienceId: string, handle: string) {
    return this.http.request<{ data: Playtester }>({ method: 'POST', path: `/v1/worlds/experiences/${e(experienceId)}/playtesters`, body: { handle } });
  }

  removePlaytester(experienceId: string, userId: string) {
    return this.http.request<DeleteSpatialSceneGrantResponse>({ method: 'DELETE', path: `/v1/worlds/experiences/${e(experienceId)}/playtesters/${e(userId)}` });
  }

  chatSettings(experienceId: string) {
    return this.http.request<GetWorldExperienceChatSettingResponse>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/chat-settings` });
  }

  /** Text chat off, or the strict filter for everyone (never looser than the platform). */
  setChatSettings(experienceId: string, input: Partial<ChatSettings>) {
    return this.http.request<GetWorldExperienceChatSettingResponse>({ method: 'PUT', path: `/v1/worlds/experiences/${e(experienceId)}/chat-settings`, body: input });
  }

  /** Crew-only and country limits (the owner and team are never limited), plus the owner's crew. */
  accessLimits(experienceId: string) {
    return this.http.request<{ data: CarnivalAccessLimits }>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/access-limits` });
  }

  /** Limit who can play: crewOnly, and countryMode all | allow | block with ISO country codes. */
  setAccessLimits(experienceId: string, input: { crewOnly?: boolean; countryMode?: 'all' | 'allow' | 'block'; countries?: string[] }) {
    return this.http.request<{ data: CarnivalAccessLimits }>({ method: 'PUT', path: `/v1/worlds/experiences/${e(experienceId)}/access-limits`, body: input });
  }

  /** The listings the game's page showcases, and the owner's live Crossly listings that can be picked. */
  showcase(experienceId: string) {
    return this.http.request<{ data: { showcase: CarnivalShowcaseListing[]; candidates: CarnivalShowcaseListing[] } }>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/showcase` });
  }

  /** Set the showcased listings (Crossly shop slugs of the owner's live listings, max 12, in order). */
  setShowcase(experienceId: string, listingIds: string[]) {
    return this.http.request<{ data: { showcase: CarnivalShowcaseListing[] } }>({ method: 'PUT', path: `/v1/worlds/experiences/${e(experienceId)}/showcase`, body: { listingIds } });
  }

  /**
   * The game's translations: per language its name, description and in-game strings (key -> text), the English
   * source (the Details and the string table) and what each language still misses.
   */
  localization(experienceId: string) {
    return this.http.request<{ data: CarnivalLocalization }>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/localization` });
  }

  /** Save languages: each one sent replaces that language, the rest stay. `en` holds the source string table. */
  saveLocalization(experienceId: string, locales: Record<string, Partial<CarnivalLocaleEntry>>) {
    return this.http.request<{ data: CarnivalLocalization }>({ method: 'PUT', path: `/v1/worlds/experiences/${e(experienceId)}/localization`, body: { locales } });
  }

  /** Remove one language. */
  removeLocale(experienceId: string, locale: string) {
    return this.http.request<{ data: CarnivalLocalization }>({ method: 'DELETE', path: `/v1/worlds/experiences/${e(experienceId)}/localization/${e(locale)}` });
  }

  /** Import a sheet (`key`, then a column per language; rows `@name`, `@description`). `dryRun` previews only. */
  importLocalizationCsv(experienceId: string, csv: string, opts: { dryRun?: boolean } = {}) {
    return this.http.request<{ data: CarnivalLocalizationImport }>({ method: 'POST', path: `/v1/worlds/experiences/${e(experienceId)}/localization/import`, body: { csv, ...opts } });
  }

  /** The translations as one CSV sheet; `locales` picks the columns after English. */
  exportLocalizationCsv(experienceId: string, locales?: string[]) {
    return this.http.request<string>({
      method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/localization/export`, query: locales?.length ? { locales: locales.join(',') } : {},
    });
  }

  /** The content maturity questionnaire, the published rating and any rating waiting for the next publish. */
  maturity(experienceId: string) {
    return this.http.request<{ data: CarnivalMaturity }>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/maturity` });
  }

  /** Answer the questionnaire. Stricter applies now; looser or a first Mature waits for the next reviewed publish. */
  setMaturity(experienceId: string, answers: Record<string, unknown>) {
    return this.http.request<{ data: CarnivalMaturity & { takesEffect: 'now' | 'next_publish' } }>({ method: 'PUT', path: `/v1/worlds/experiences/${e(experienceId)}/maturity`, body: { answers } });
  }

  /** Edit a release version's changelog (the game page's What's new). */
  setChangelog(experienceId: string, placeId: string, versionId: string, notes: string) {
    return this.http.request<UpdateWorldExperiencePlaceVersionNoteResponse>({
      method: 'PUT',
      path: `/v1/worlds/experiences/${e(experienceId)}/places/${e(placeId)}/versions/${e(versionId)}/notes`,
      body: { notes },
    });
  }

  /** Restore an archived game, or a deleted one within 30 days; it comes back private. */
  restore(experienceId: string) {
    return this.http.request<WorldExperienceResponse>({ method: 'POST', path: `/v1/worlds/experiences/${e(experienceId)}/restore`, body: {} });
  }

  /** Delete a 3D game (a tombstone, restorable for 30 days). `confirmName` is the game's name. */
  delete(experienceId: string, confirmName: string) {
    return this.http.request<DeleteWorldExperienceResponse>({ method: 'DELETE', path: `/v1/worlds/experiences/${e(experienceId)}`, body: { confirmName } });
  }

  /** Delete a Classic game (unpublished, then a tombstone restorable for 30 days). */
  deleteClassic(packageId: string, confirmName: string) {
    return this.http.request<DeleteWorldGamePackageResponse>({ method: 'DELETE', path: `/v1/world/games/packages/${e(packageId)}`, body: { confirmName } });
  }

  /** Ask another Crossly account (handle or email) to take over a 3D game you own. Nothing moves until they accept. */
  requestTransfer(experienceId: string, input: { to: string; note?: string }) {
    return this.http.request<{ data: GameTransferRequest }>({ method: 'POST', path: `/v1/worlds/experiences/${e(experienceId)}/transfer-requests`, body: input });
  }

  /** Transfer requests you were asked (incoming) or sent (outgoing), newest first. */
  transferRequests(q: { direction?: 'incoming' | 'outgoing' | 'all'; status?: GameTransferStatus | 'all'; experienceId?: string } = {}) {
    return this.http.request<{ data: GameTransferRequest[] }>({ method: 'GET', path: '/v1/worlds/transfer-requests', query: { ...q } });
  }

  transferRequest(requestId: string) {
    return this.http.request<{ data: GameTransferRequest }>({ method: 'GET', path: `/v1/worlds/transfer-requests/${e(requestId)}` });
  }

  /** Accept a transfer asked of you: the game is yours now (needs a creator plan slot). */
  acceptTransfer(requestId: string) {
    return this.http.request<{ data: GameTransferRequest }>({ method: 'POST', path: `/v1/worlds/transfer-requests/${e(requestId)}/accept`, body: {} });
  }

  declineTransfer(requestId: string) {
    return this.http.request<{ data: GameTransferRequest }>({ method: 'POST', path: `/v1/worlds/transfer-requests/${e(requestId)}/decline`, body: {} });
  }

  /** Cancel a transfer request you sent while it waits. */
  cancelTransfer(requestId: string) {
    return this.http.request<{ data: GameTransferRequest }>({ method: 'POST', path: `/v1/worlds/transfer-requests/${e(requestId)}/cancel`, body: {} });
  }

  restoreClassic(packageId: string) {
    return this.http.request<CreateWorldGamePackageRestoreResponse>({ method: 'POST', path: `/v1/world/games/packages/${e(packageId)}/restore`, body: {} });
  }
}
