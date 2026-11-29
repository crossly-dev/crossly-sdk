// ─── Crossly Carnival: discovery (charts, search, Carnival Plaza, votes, links) ──
//
// docs/creator/06-DISCOVERY-LAUNCHER.md. The shapes the discovery reads answer
// (api services/worlds/discovery/*, shared worlds/discovery-view.ts), mirrored
// here because the SDK carries no workspace dependency. The methods live on
// `worlds` (resources/worlds.ts). Reads need worlds:read or world:read; votes
// and favourites are a PLAYER's (worlds:play, never an experience key).

import type { LauncherPortal } from './worlds.js';

export type WorldsChartId = 'top-playing' | 'trending' | 'top-rated' | 'new-rising' | 'friends' | 'most-favorited';
export type WorldsGenre =
  | 'hangout' | 'obby' | 'adventure' | 'roleplay' | 'shopping' | 'social' | 'sports' | 'strategy' | 'simulation' | 'arcade' | 'card_games' | 'other';
export type WorldsDevice = 'phone' | 'tablet' | 'desktop' | 'vr';

/** A launcher portal with what charts, search and tiles also show. */
export interface DiscoveryTile extends LauncherPortal {
  genre: WorldsGenre;
  devices: string[];
  maxPlayers: number | null;
  up: number;
  down: number;
  /** Whole-number thumbs-up percentage (null: no votes yet). */
  thumbsUp: number | null;
  favorites: number;
  /** Paid placement: `label` is then always "Sponsored". Never in charts or search. */
  sponsored: boolean;
  label: string | null;
  campaignId: string | null;
  /** The creator's shop (Crossly Carnival and Classic games). */
  shop: { username: string; href: string } | null;
}

export interface DiscoveryRow {
  id: string;
  title: string;
  chart: WorldsChartId | null;
  genre: WorldsGenre | null;
  tiles: DiscoveryTile[];
}

export interface DiscoveryRowsView { weights: string; generatedAt: string; rows: DiscoveryRow[] }

export interface ChartViewEntry extends DiscoveryTile { rank: number; value: number }

export interface ChartView {
  chart: WorldsChartId;
  label: string;
  blurb: string;
  genre: WorldsGenre | null;
  generatedAt: string;
  entries: ChartViewEntry[];
}

export interface SearchViewEntry extends DiscoveryTile { relevance: number; exact: boolean }

export interface SearchView { q: string; generatedAt: string; results: SearchViewEntry[]; suggestion: ChartView | null }

export interface WorldsSearchParams {
  q: string;
  genre?: WorldsGenre;
  /** 'everyone' keeps to Everyone experiences; 'mature' allows all three (still capped by your Mature eligibility). */
  rating?: 'everyone' | 'teen' | 'mature';
  device?: WorldsDevice;
  /** One server holds at least this many players. */
  players?: number;
  /** Minimum thumbs-up percentage. */
  minThumbs?: number;
  live?: boolean;
  friends?: boolean;
  limit?: number;
}

export interface VoteEligibility { eligible: boolean; playedSeconds: number; remainingSeconds: number }

export interface DiscoveryMine {
  key: string;
  vote: 'up' | 'down' | null;
  favorite: boolean;
  eligibility: VoteEligibility;
  up: number;
  down: number;
  thumbsUp: number | null;
  favorites: number;
}

export interface PlazaBoard { chart: WorldsChartId; label: string; lines: Array<{ key: string; title: string; note: string; href: string }> }

export interface PlazaView {
  weights: string;
  generatedAt: string;
  /** The ring in slot order (<= 12); a sponsored portal can only be the last. */
  ring: DiscoveryTile[];
  rising: DiscoveryTile[];
  featured: DiscoveryTile | null;
  featuredNote: string | null;
  boards: PlazaBoard[];
  firstPartyShare: number;
}

export interface WorldLink {
  experienceId: string;
  key: string;
  title: string;
  subtitle: string;
  thumbnail: string | null;
  ccu: number;
  rating: 'everyone' | 'teen' | 'mature';
  descriptors?: string[];
  reason: 'placed' | 'seller' | 'card_game';
  href: string;
}

export interface WorldShopLink { experienceId: string; username: string; displayName: string | null; href: string; listings: number }

export interface WorldLinksPage { data: WorldLink[]; pagination: { limit: number; nextCursor: string | null; hasMore: boolean } }
export interface DiscoveryTilesPage { data: DiscoveryTile[]; pagination: { limit: number; nextCursor: string | null; hasMore: boolean } }

// ── The /games launcher: a game's page, its servers, friends, Continue playing ──

export interface GameStoreItem {
  id: string;
  kind: 'pass' | 'product' | 'subscription' | 'private_server' | 'paid_access';
  name: string;
  description: string;
  iconUrl: string | null;
  priceCents: number;
  currency: string;
  recurring: boolean;
  /** A paid random item: its odds are on the checkout sheet before paying. */
  paidRandom: boolean;
  owned: boolean;
}

export interface GameDetail {
  key: string;
  /** The Crossly Carnival experience id (null: a Classic game, card game or table). */
  experienceId: string | null;
  tile: DiscoveryTile;
  description: string;
  tags: string[];
  genreLabel: string;
  creator: { name: string; href: string | null; house: boolean };
  media: string[];
  visits: number;
  createdAt: string | null;
  updatedAt: string | null;
  rating: { rating: 'everyone' | 'teen' | 'mature'; label: string; descriptors: string[]; notices: string[] };
  places: number;
  serverBrowser: boolean;
  store: GameStoreItem[];
  updates: Array<{ number: number; notes: string; at: string }>;
  /** `crossly-world://worlds/<id>`: opens it in the Crossly World app. */
  appLink: string | null;
}

export interface GameServer {
  id: string;
  placeId: string;
  placeName: string;
  region: string;
  players: number;
  maxPlayers: number;
  full: boolean;
  friends: Array<{ userId: string; name: string }>;
}

export interface GameServersView {
  key: string;
  experienceId: string;
  generatedAt: string;
  servers: GameServer[];
  total: number;
  privateServers: Array<{ subscriptionId: string; name: string; placeId: string | null; status: string; currentPeriodEnd: string }>;
}

export interface FriendsPlayingView {
  friends: Array<{
    userId: string;
    name: string;
    avatarUrl: string | null;
    playing: { key: string; title: string; href: string; thumbnail: string | null; joinable: boolean } | null;
  }>;
  playing: number;
}
