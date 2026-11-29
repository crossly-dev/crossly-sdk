import type { HttpClient } from './_shared.js';
import type {
  CreateWorldGamePackagePublishResponse,
  CreateWorldGamePackageUnpublishResponse,
  CreateWorldGamePackageVersionSubmitResponse,
  CreateWorldGameRatingResponse,
  CreateWorldGameReportResponse,
  CreateWorldGameStoreCheckoutResponse,
  CreateWorldGameStoreCheckoutResponseData,
  GetWorldGameLeaderboardResponse,
  GetWorldGamePackageResponse,
  GetWorldGameResponse,
  GetWorldGameTemplateResponse,
  ListWorldGamePackagesResponse,
  ListWorldGameRewardsResponse,
  ListWorldGamesResponse,
} from '../generated/api-types.js';

// ─── Crossly World game packages ──────────────────────────────────────────
//
// Build a game as a folder (docs/WORLD-GAME-PACKAGES.md), submit it, and once
// a person reviews it, it is in the Game Directory for anyone to place. A game
// may have a store (items and passes, sold through Crossly checkout) and a
// reward table, granted only against the live, reviewed version. Reads need
// inventory:read; buying needs world:write; submitting needs world:create.

export type GameRecord = Record<string, unknown>;

/** One file of a package: its package-relative path and its bytes, base64. */
export interface GamePackageFile { path: string; base64: string }

export interface GamePackageSubmit {
  files: GamePackageFile[];
  /** What a copy of the game piece costs in COSM base units (6 decimals), as a string. Default 1 COSM. */
  piecePriceBaseUnits?: string;
  maxSupply?: number | null;
  /** false: store it as a draft, checked but not queued for review (send it later with `submitVersion`). */
  submit?: boolean;
}

export type ClassicVersionState = 'draft' | 'pending' | 'approved' | 'rejected' | 'withdrawn' | 'cancelled';

export interface ClassicVersions {
  packageId: string;
  slug: string;
  published: boolean;
  unpublishedAt: string | null;
  liveVersion: string | null;
  versions: Array<{ id: string; semver: string; state: ClassicVersionState; live: boolean; note: string | null; decidedAt: string | null; submittedAt: string; documents: string[]; maxMinutes: number | null; report: Record<string, unknown> }>;
}

export interface ClassicPlayStats {
  days: number;
  totals: Record<string, unknown>;
  playingNow: number;
  score: number;
  testImpressions: { granted: number; served: number; done: boolean } | null;
  daily: Array<{ day: string; uniques: number; sessions: number; newPlayers: number; playtimeSeconds: number; firstPlayBounces: number; d1Retained: number; d7Retained: number; d28Retained: number; votes: number; reports: number; crashes: number; spendCents: number }>;
}

/** A package checked as a submission would be, nothing stored (world-kit validate). */
export interface GamePackageCheck { ok: boolean; issues: Array<{ path: string; message: string }>; fits: Record<string, boolean>; totalBytes: number; manifest: { id: string; name: string; version: string; mode: string } | null }

export interface GamePackageSubmitted {
  package: { id: string; slug: string; designId: string };
  version: { id: string; semver: string; designVersion: number; state: string };
  store: Array<{ itemId: string; kind: string; name: string; priceCents: number; cosmeticId: string }>;
  fits: Record<string, boolean>;
}

/** One sale from a game store — never who bought. */
export interface GameStoreReceipt { id: string; itemId: string; kind: 'item' | 'pass'; name: string; paidCents: number | null; edition: number | null; acquiredAt: string }

export type GameStoreCheckout = CreateWorldGameStoreCheckoutResponseData;

export class WorldGamesResource {
  constructor(private readonly http: HttpClient) {}

  /** The Game Directory: every live, reviewed game. */
  list() {
    return this.http.request<ListWorldGamesResponse>({ method: 'GET', path: '/v1/world/games' });
  }

  /** One live game, its store, and which items you own. */
  get(id: string) {
    return this.http.request<GetWorldGameResponse>({ method: 'GET', path: `/v1/world/games/${encodeURIComponent(id)}` });
  }

  /** Your packages, each with its latest version and review state. */
  packages() {
    return this.http.request<ListWorldGamePackagesResponse>({ method: 'GET', path: '/v1/world/games/packages' });
  }

  /** One of your packages, every version. */
  package(id: string) {
    return this.http.request<GetWorldGamePackageResponse>({ method: 'GET', path: `/v1/world/games/packages/${encodeURIComponent(id)}` });
  }

  /** Store sales of one of your packages, newest first — never who bought. Cursor-paged. Needs worlds:monetize (or sales:read). */
  receipts(id: string, params: { cursor?: string; limit?: number } = {}) {
    const query = { ...(params.cursor ? { cursor: params.cursor } : {}), ...(params.limit ? { limit: params.limit } : {}) };
    return this.http.request<{ data: GameStoreReceipt[]; pagination: { limit: number; nextCursor: string | null; hasMore: boolean } }>({ method: 'GET', path: `/v1/world/games/packages/${encodeURIComponent(id)}/receipts`, query });
  }

  /** A fresh package from a template (table, arena, object; collection = an NFT capability declaration): world-kit init. */
  template(kind: 'table' | 'arena' | 'object' | 'collection', id = 'my-game', name = 'My Game') {
    return this.http.request<GetWorldGameTemplateResponse>({ method: 'GET', path: `/v1/world/games/templates/${encodeURIComponent(kind)}`, query: { id, name } });
  }

  /** Validate a package exactly as a submission is checked, storing nothing: world-kit validate. */
  check(files: GamePackageFile[]) {
    return this.http.request<{ data: GamePackageCheck }>({ method: 'POST', path: '/v1/world/games/packages/check', body: { files } });
  }

  submit(input: GamePackageSubmit) {
    return this.http.request<{ data: GamePackageSubmitted }>({ method: 'POST', path: '/v1/world/games/packages', body: input });
  }

  /** Every version of one of your Classic games, its state, and which is live. */
  versions(id: string) {
    return this.http.request<{ data: ClassicVersions }>({ method: 'GET', path: `/v1/world/games/packages/${encodeURIComponent(id)}/versions` });
  }

  /** Send a draft version to review (Starter seller plan or higher). */
  submitVersion(id: string, semver: string) {
    return this.http.request<CreateWorldGamePackageVersionSubmitResponse>({ method: 'POST', path: `/v1/world/games/packages/${encodeURIComponent(id)}/versions/${encodeURIComponent(semver)}/submit`, body: {} });
  }

  /** Make an approved version the one every placed copy runs, and list the game again (Starter+). */
  publish(id: string, version: string) {
    return this.http.request<CreateWorldGamePackagePublishResponse>({ method: 'POST', path: `/v1/world/games/packages/${encodeURIComponent(id)}/publish`, body: { version } });
  }

  /** Take the game off the Directory and the launcher, its store off sale; placed copies keep running (no plan needed). */
  unpublish(id: string) {
    return this.http.request<CreateWorldGamePackageUnpublishResponse>({ method: 'POST', path: `/v1/world/games/packages/${encodeURIComponent(id)}/unpublish`, body: {} });
  }

  /** Play stats: totals for the last `days` (1-90, default 30), the daily series the launcher ranks on, the score, players now. Needs worlds:analytics (or inventory:read). */
  stats(id: string, days = 30) {
    return this.http.request<{ data: ClassicPlayStats }>({ method: 'GET', path: `/v1/world/games/packages/${encodeURIComponent(id)}/stats`, query: { days } });
  }

  /** Buy an item or pass from a game store: answers a client secret for the payment. */
  checkout(id: string, itemId: string) {
    return this.http.request<CreateWorldGameStoreCheckoutResponse>({ method: 'POST', path: `/v1/world/games/${encodeURIComponent(id)}/store/${encodeURIComponent(itemId)}/checkout`, body: {} });
  }

  /** Rewards you won in games. */
  rewards() {
    return this.http.request<ListWorldGameRewardsResponse>({ method: 'GET', path: '/v1/world/games/rewards' });
  }

  /** A live game leaderboard, this week and all time (scoring null: it keeps no board). */
  leaderboard(id: string) {
    return this.http.request<GetWorldGameLeaderboardResponse>({ method: 'GET', path: `/v1/world/games/${encodeURIComponent(id)}/leaderboard` });
  }

  /** Rate a game you played, 1 to 5 stars. */
  rate(id: string, stars: number) {
    return this.http.request<CreateWorldGameRatingResponse>({ method: 'POST', path: `/v1/world/games/${encodeURIComponent(id)}/rating`, body: { stars } });
  }

  /** Report a game to staff: broken | unfair | offensive | scam | other. */
  report(id: string, reason: 'broken' | 'unfair' | 'offensive' | 'scam' | 'other', detail?: string) {
    return this.http.request<CreateWorldGameReportResponse>({ method: 'POST', path: `/v1/world/games/${encodeURIComponent(id)}/report`, body: { reason, detail } });
  }
}
