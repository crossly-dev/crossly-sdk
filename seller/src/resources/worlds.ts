import type { HttpClient } from './_shared.js';
import type {
  ChartView, DiscoveryMine, DiscoveryRowsView, DiscoveryTilesPage, FriendsPlayingView, GameDetail, GameServersView, PlazaView, SearchView, WorldLinksPage, WorldShopLink, WorldsChartId, WorldsGenre, WorldsSearchParams,
} from './worlds-discovery.js';
import type {
  CreateWorldExperienceReservedServerResponse,
  GetWorldMePrefResponse,
  ListWorldExperiencePlaceVersionsItem,
  ListWorldExperiencePlaceVersionsResponse,
  ListWorldRegionsItem,
  ListWorldRegionsResponse,
  WorldExperiencePlaceVersionResponse,
} from '../generated/api-types.js';

// ─── Crossly Carnival: experiences, places, versions, servers, join ─────────
//
// Build an experience (a seller's Roblox-parity game or hangout), upload
// version bundles of its places, publish one, open it, and see its live
// servers (docs/creator/09 §4.1–4.4). Writes need a Starter plan or higher
// (402 plan_required / creator_limit_reached — see isCreatorPlanRefusal).
// Scopes: worlds:read, worlds:write, worlds:publish; joining is worlds:play
// (the player's own token — an experience key can never join).

export interface WorldsExperience {
  id: string;
  slug: string;
  name: string;
  description: string;
  genre: string;
  rating: 'everyone' | 'teen' | 'mature' | string;
  /** Content descriptors + interactive elements from the rating questionnaire. */
  ratingDescriptors?: string[];
  visibility: 'private' | 'public' | string;
  status: 'active' | 'archived' | string;
  iconUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WorldsPlace {
  id: string;
  experienceId: string;
  name: string;
  isStart: boolean;
  maxPlayers: number;
  fillTargetPct: number;
  socialSlots: number;
  emptyShutdownS: number;
  currentVersionId: string | null;
  createdAt: string;
}

export type WorldsVersion = ListWorldExperiencePlaceVersionsItem;

export interface WorldsServer {
  id: string;
  placeId: string;
  versionId: string;
  region: string;
  kind: 'public' | 'reserved' | string;
  status: string;
  players: number;
  maxPlayers: number;
  health: Record<string, unknown>;
  startedAt: string | null;
  lastHeartbeatAt: string | null;
}

/** A place project as one document (what `crossly worlds publish` uploads). */
export interface WorldsBundle {
  format: 'crossly-worlds-project/1';
  files: Array<{ path: string; text: string }>;
}

export interface WorldsJoin {
  status: 'ready' | 'starting';
  serverId: string;
  experienceId: string;
  placeId: string;
  region: string;
  /** ready: wss URL of the server; open it with `?ticket=` and `subprotocol`. */
  url?: string;
  ticket?: string;
  ticketExpiresAt?: string;
  protocolVersion?: number;
  subprotocol?: string;
  /** starting: ask again after this long (the same server keeps your seat). */
  retryAfterMs?: number;
  reason: string;
}

export interface WorldsExperienceInput {
  name: string;
  description?: string;
  genre?: string;
  /** Stricter than the questionnaire only; 'mature' needs an ID-verified adult (18+). */
  rating?: 'everyone' | 'teen' | 'mature';
  iconUrl?: string | null;
}

export interface WorldsPlaceInput {
  name?: string;
  maxPlayers?: number;
  fillTargetPct?: number;
  socialSlots?: number;
  emptyShutdownS?: number;
}


// ─── Crossly Carnival: discovery (the Carnival Plaza launcher) ──────────────────
//
// docs/creator/06-DISCOVERY-LAUNCHER.md. One read every client draws: portals
// for Classic games, Crossly's own card games and the Commons card tables,
// with players right now, your friends inside, the ranking score (published
// weights) and where Play goes. Needs inventory:read.

export type LauncherRow = 'top' | 'new' | 'friends' | 'more';

export interface LauncherPortal {
  key: string;
  kind: 'classic' | 'first_party' | 'tcg_table' | 'worlds';
  row: LauncherRow;
  slot: number;
  title: string;
  subtitle: string;
  thumbnail: string | null;
  rating: 'everyone' | 'teen' | 'mature';
  /** Content descriptors shown with the rating badge. */
  descriptors?: string[];
  stars: { average: number | null; count: number } | null;
  ccu: number;
  friends: Array<{ userId: string; name: string }>;
  friendsCount: number;
  firstParty: boolean;
  newAndRising: boolean;
  score: number;
  play: { href: string; place: string | null };
}

export interface LauncherView {
  weights: string;
  generatedAt: string;
  firstPartyShare: number;
  portals: LauncherPortal[];
}

export interface WorldsShutdownInput {
  /** soft (default): players move to fresh servers first; hard: stop now. */
  mode?: 'soft' | 'hard';
  /** all (default) or outdated: only servers not on a version the place serves. */
  scope?: 'all' | 'outdated';
  placeId?: string;
  /** Seconds the soft move may take (5-120, default 30). */
  deadlineS?: number;
  /** Shown to players on their way out. */
  reason?: string;
}

export interface WorldsShutdown {
  mode: 'soft' | 'hard';
  scope: 'all' | 'outdated';
  moving: number;
  draining: number;
  stopped: number;
  deadlineAt: string | null;
}

export type WorldsRegionProbe = ListWorldRegionsItem;

export class WorldsResource {
  constructor(private readonly http: HttpClient) {}

  /** Your experiences, newest first (cursor-paged). */
  list(params: { cursor?: string; limit?: number } = {}) {
    return this.http.request<{ data: WorldsExperience[]; pagination: { limit: number; nextCursor: string | null; hasMore: boolean } }>({ method: 'GET', path: '/v1/worlds/experiences', query: params });
  }

  /** Create an experience with a start place. */
  create(input: WorldsExperienceInput, opts: { idempotencyKey?: string } = {}) {
    return this.http.request<{ data: WorldsExperience & { places: WorldsPlace[] } }>({ method: 'POST', path: '/v1/worlds/experiences', body: input, idempotencyKey: opts.idempotencyKey });
  }

  /** One experience with its places, live CCU and server count. */
  get(id: string) {
    return this.http.request<{ data: WorldsExperience & { places: WorldsPlace[]; ccu: number; servers: number } }>({ method: 'GET', path: `/v1/worlds/experiences/${encodeURIComponent(id)}` });
  }

  update(id: string, input: Partial<WorldsExperienceInput>) {
    return this.http.request<{ data: WorldsExperience }>({ method: 'PATCH', path: `/v1/worlds/experiences/${encodeURIComponent(id)}`, body: input });
  }

  /** Open to players (needs a published start place). worlds:publish. */
  open(id: string) {
    return this.http.request<{ data: WorldsExperience }>({ method: 'POST', path: `/v1/worlds/experiences/${encodeURIComponent(id)}/open`, body: {} });
  }

  /** Private again (only you can join). worlds:publish. */
  close(id: string) {
    return this.http.request<{ data: WorldsExperience }>({ method: 'POST', path: `/v1/worlds/experiences/${encodeURIComponent(id)}/close`, body: {} });
  }

  /** Archive: closed, servers drain, plan slot freed, data kept. */
  archive(id: string) {
    return this.http.request<{ data: WorldsExperience }>({ method: 'POST', path: `/v1/worlds/experiences/${encodeURIComponent(id)}/archive`, body: {} });
  }

  places(id: string) {
    return this.http.request<{ data: WorldsPlace[] }>({ method: 'GET', path: `/v1/worlds/experiences/${encodeURIComponent(id)}/places` });
  }

  createPlace(id: string, input: WorldsPlaceInput) {
    return this.http.request<{ data: WorldsPlace }>({ method: 'POST', path: `/v1/worlds/experiences/${encodeURIComponent(id)}/places`, body: input });
  }

  updatePlace(id: string, placeId: string, input: WorldsPlaceInput) {
    return this.http.request<{ data: WorldsPlace }>({ method: 'PATCH', path: `/v1/worlds/experiences/${encodeURIComponent(id)}/places/${encodeURIComponent(placeId)}`, body: input });
  }

  /** Make this the place a plain join lands in. */
  setStartPlace(id: string, placeId: string) {
    return this.http.request<{ data: WorldsPlace }>({ method: 'POST', path: `/v1/worlds/experiences/${encodeURIComponent(id)}/places/${encodeURIComponent(placeId)}/start`, body: {} });
  }

  versions(id: string, placeId: string) {
    return this.http.request<ListWorldExperiencePlaceVersionsResponse>({ method: 'GET', path: `/v1/worlds/experiences/${encodeURIComponent(id)}/places/${encodeURIComponent(placeId)}/versions` });
  }

  /** Upload a version bundle. Not live until `publishVersion`. */
  uploadVersion(id: string, placeId: string, bundle: WorldsBundle, notes?: string, opts: { idempotencyKey?: string } = {}) {
    return this.http.request<WorldExperiencePlaceVersionResponse>({ method: 'POST', path: `/v1/worlds/experiences/${encodeURIComponent(id)}/places/${encodeURIComponent(placeId)}/versions`, body: { bundle, notes }, idempotencyKey: opts.idempotencyKey, timeoutMs: 120_000 });
  }

  /** Make a version current — publish, or roll back to an older one. worlds:publish. */
  publishVersion(id: string, placeId: string, versionId: string) {
    return this.http.request<WorldExperiencePlaceVersionResponse>({ method: 'POST', path: `/v1/worlds/experiences/${encodeURIComponent(id)}/places/${encodeURIComponent(placeId)}/versions/${encodeURIComponent(versionId)}/publish`, body: {} });
  }

  /** Live servers: place, version, region, players, health. */
  servers(id: string) {
    return this.http.request<{ data: WorldsServer[] }>({ method: 'GET', path: `/v1/worlds/experiences/${encodeURIComponent(id)}/servers` });
  }

  /**
   * Shut down servers. `mode: 'soft'` (default) teleports every player to a fresh
   * server of the place's current version first — "migrate to latest" with
   * `scope: 'outdated'`, a restart with `scope: 'all'`; `'hard'` stops now.
   * worlds:publish.
   */
  shutdownServers(id: string, input: WorldsShutdownInput = {}) {
    return this.http.request<{ data: WorldsShutdown }>({ method: 'POST', path: `/v1/worlds/experiences/${encodeURIComponent(id)}/servers/shutdown`, body: input });
  }

  /**
   * Live server regions and a probe URL each (worlds:play). GET each probe a few
   * times, then pass the best round trips as `pings` to `join` to land in the
   * nearest region with room.
   */
  regions() {
    return this.http.request<ListWorldRegionsResponse>({ method: 'GET', path: '/v1/worlds/regions' });
  }

  /** An access code for a reserved server of a place. The code is returned once. */
  reserveServer(id: string, placeId: string, opts: { label?: string; ttlHours?: number } = {}) {
    return this.http.request<CreateWorldExperienceReservedServerResponse>({ method: 'POST', path: `/v1/worlds/experiences/${encodeURIComponent(id)}/reserved-servers`, body: { placeId, ...opts } });
  }

  /**
   * Join as the token's owner (worlds:play): a server and a 60-second,
   * single-use ticket. `status: 'starting'` (HTTP 202) means a server is
   * booting for you — call again after `retryAfterMs`. @crossly/realtime's
   * `joinWorld` + `connectWorld` do the waiting and the socket. `serverId`
   * joins that public server from `gameServers()` (409 server_full /
   * server_gone when it cannot take you).
   */
  join(id: string, input: { placeId?: string; followUserId?: string; reservedCode?: string; serverId?: string; pings?: Record<string, number> } = {}) {
    return this.http.request<{ data: WorldsJoin }>({ method: 'POST', path: `/v1/worlds/experiences/${encodeURIComponent(id)}/join`, body: input });
  }

  /** Your Crossly Carnival choices (whether games may see your Crossly wallet address). */
  prefs() {
    return this.http.request<GetWorldMePrefResponse>({ method: 'GET', path: '/v1/worlds/me/prefs' });
  }

  setPrefs(input: { shareWalletAddress: boolean }) {
    return this.http.request<GetWorldMePrefResponse>({ method: 'PUT', path: '/v1/worlds/me/prefs', body: input });
  }

  /** The Carnival Plaza launcher: twelve ring portals (friends' pick, new & rising, top; first-party capped at 25%) then the rest. */
  launcher() {
    return this.http.request<{ data: LauncherView }>({ method: 'GET', path: '/v1/worlds/launcher' });
  }

  // ── Discovery (docs/creator/06): rows, charts, search, the Carnival Plaza, votes, favourites, buyer-led links ──

  /** The Play hub's rows for you (at most one tile paid, always labelled "Sponsored"). */
  discover() {
    return this.http.request<{ data: DiscoveryRowsView }>({ method: 'GET', path: '/v1/worlds/discover/rows' });
  }

  /** A chart (organic only): top-playing, trending, top-rated, new-rising, friends, most-favorited; optionally one genre. */
  chart(chart: WorldsChartId, params: { genre?: WorldsGenre; limit?: number } = {}) {
    return this.http.request<{ data: ChartView }>({ method: 'GET', path: `/v1/worlds/charts/${encodeURIComponent(chart)}`, query: params });
  }

  /** Search experiences (typo-tolerant, synonyms) with filters. No results suggests a chart. */
  search(params: WorldsSearchParams) {
    return this.http.request<{ data: SearchView }>({ method: 'GET', path: '/v1/worlds/search', query: params });
  }

  /** The Carnival Plaza district: ring, new & rising row, featured stage, chart boards. */
  plaza() {
    return this.http.request<{ data: PlazaView }>({ method: 'GET', path: '/v1/worlds/plaza' });
  }

  /** An experience's votes and favourites, your vote, and whether you may vote yet (key: worlds:<id>, classic:<id>, tcg:<game>, cards:<game>). */
  discovery(key: string) {
    return this.http.request<{ data: DiscoveryMine }>({ method: 'GET', path: `/v1/worlds/discover/experiences/${encodeURIComponent(key)}` });
  }

  /** Thumbs up / down, or null to withdraw. Counts after 10 minutes of play (403 vote_needs_playtime before). worlds:play. */
  vote(key: string, vote: 'up' | 'down' | null) {
    return this.http.request<{ data: DiscoveryMine }>({ method: 'PUT', path: '/v1/worlds/votes', body: { key, vote } });
  }

  /** Favourite or un-favourite (idempotent). worlds:play. */
  favorite(key: string, favorite: boolean) {
    return this.http.request<{ data: DiscoveryMine }>({ method: 'PUT', path: '/v1/worlds/favorites', body: { key, favorite } });
  }

  /** Your favourite experiences that are still open. worlds:play. */
  favorites() {
    return this.http.request<DiscoveryTilesPage>({ method: 'GET', path: '/v1/worlds/favorites' });
  }

  /** "Try it in Crossly Carnival": worlds a Crossly listing (its shop slug) appears in, then the seller's other worlds. */
  linksForListing(slug: string) {
    return this.http.request<WorldLinksPage>({ method: 'GET', path: `/v1/worlds/links/listing/${encodeURIComponent(slug)}` });
  }

  /** "Games by this seller" on Crossly Carnival. */
  linksForSeller(username: string) {
    return this.http.request<WorldLinksPage>({ method: 'GET', path: `/v1/worlds/links/seller/${encodeURIComponent(username)}` });
  }

  /** Where to play a card game: Crossly's own game, its Commons tables, creator worlds that tag it. */
  linksForCardGame(game: string) {
    return this.http.request<WorldLinksPage>({ method: 'GET', path: `/v1/worlds/links/card-game/${encodeURIComponent(game)}` });
  }

  /** A game's page as the /games launcher shows it (game: a Crossly Carnival experience id or any experience key). */
  game(game: string) {
    return this.http.request<{ data: GameDetail }>({ method: 'GET', path: `/v1/worlds/games/${encodeURIComponent(game)}` });
  }

  /** A Crossly Carnival game's public servers (friends' first) and the private servers you pay for. Join one with `join(id, { serverId })`. */
  gameServers(game: string) {
    return this.http.request<{ data: GameServersView }>({ method: 'GET', path: `/v1/worlds/games/${encodeURIComponent(game)}/servers` });
  }

  /** Continue playing: what you played lately that is still open, newest first. worlds:play. */
  recent() {
    return this.http.request<DiscoveryTilesPage>({ method: 'GET', path: '/v1/worlds/recent' });
  }

  /** Your friends and where each is playing right now. worlds:play. */
  friendsPlaying() {
    return this.http.request<{ data: FriendsPlayingView }>({ method: 'GET', path: '/v1/worlds/friends/playing' });
  }

  /** An open experience's way back to commerce: its creator's shop. */
  shopOf(experienceId: string) {
    return this.http.request<{ data: WorldShopLink }>({ method: 'GET', path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/shop` });
  }
}
