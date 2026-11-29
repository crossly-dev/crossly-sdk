import type { HttpClient } from './_shared.js';
import type { ListGameHuntsItem, ListGameHuntsResponse } from '../generated/api-types.js';

// ─── Crossly World market games (read-only) ─────────────────────────────────
//
// Price Guess (guess what a real item really sold for), scavenger hunts in
// shops (find every token, unlock the seller's coupon), pack breaks on a
// shop's stage, and speed trades at trade tables. Games are played inside the
// world; over v1 you can read the record. No game takes money or pays cash:
// prizes are pins, a few capped Crossly Bucks (when the operator turns them
// on) and sellers' own coupons. A break spot is bought on crossly.net.

export type GameKind = 'price_guess' | 'price_guess_solo' | 'hunt' | 'speed_trade' | 'break_host' | 'pack_break';

export interface GameResult {
  id: string;
  game: GameKind;
  /** The round, hunt, trade (or table) or break it was. */
  refId: string;
  score: number;
  won: boolean;
  /** Crossly Bucks won, in cents, after the daily cap. 0 while prizes are pins only. */
  prizeCents: number;
  detail: Record<string, unknown>;
  createdAt: string;
}

export interface HuntUnlock { huntId: string; title: string; place: string; code: string; reward: string; unlockedAt: string }

export interface BreakHit {
  id: string;
  breakId: string;
  breakTitle: string;
  spot: string;
  title: string;
  imageUrl: string | null;
  /** The order the spot's hits ship with. */
  orderId: string | null;
  at: string;
}

export type LiveHunt = ListGameHuntsItem;

export interface StagedBreak {
  breakId: string;
  title: string;
  product: string | null;
  status: string;
  startsAt: string | null;
  live: boolean;
  shop: { name: string; slug: string };
  /** The break's page on crossly.net -- the only place a spot is bought. Null once sold out. */
  buyUrl: string | null;
  spotsLeft: number;
  spots: Array<{ id: string; label: string; taken: boolean; buyer: string | null }>;
  hits: Array<{ id: string; breakId: string; spotId: string; spot: string; title: string; imageUrl: string | null; buyer: string | null; at: string }>;
}

export type LeaderboardGame = 'price_guess' | 'hunt' | 'speed_trade';

export interface LeaderboardRow {
  rank: number;
  /** Their name in the world, only when they chose to be seen by name; otherwise "A player". */
  name: string;
  /** The name as Crossly World's 3D boards draw it: ASCII, at most 18 characters. */
  short: string;
  named: boolean;
  /** Wins (Price Guess), hunts finished, speed trades won. */
  value: number;
  /** Price Guess only: total points, the tie-break. */
  score?: number;
}

export interface LeaderboardBoard { game: LeaderboardGame; period: 'week' | 'all'; label: string; unit: string; rows: LeaderboardRow[] }

export interface Leaderboards { week: LeaderboardBoard[]; all: LeaderboardBoard[]; weekStartsAt: string }

/** One of your hunts (spec WD6: a Branding event, built in the World). */
export interface MyHunt {
  id: string;
  title: string;
  placeSlug: string;
  stallBookingId: string | null;
  code: string | null;
  eventId: string | null;
  endsAt: string;
  endedAt: string | null;
  live: boolean;
  draft: boolean;
  tokens: Array<{ id: string; x: number; z: number }>;
  finishers: number;
}

export type HuntRewardKind = 'discount_code' | 'bucks' | 'world_item' | 'loyalty_points';

export interface HuntRules { days: number; timeLimitMinutes: number | null; hints: boolean; winners: number; ordered: boolean }

export interface HuntBuild {
  huntId: string;
  title: string;
  status: 'draft' | 'live' | 'ended';
  place: { kind: string; name: string; slug: string | null; sceneId: string };
  rules: HuntRules;
  rewards: Array<Record<string, unknown> & { kind: HuntRewardKind }>;
  doc: { target: 'hunt'; version: string; objects: Array<{ id: string; kind: 'coin' | 'clue'; position: [number, number, number]; rotationY: number; props: { order?: number; text?: string } }> };
  problems: Array<{ objectId: string | null; message: string }>;
  /** crossly-world://build/hunt/<id>: opens the builder in the Worlds app. */
  buildLink: string;
}

export type WorldEventSummary =
  | {
      kind: 'scavenger_hunt';
      huntId: string;
      status: 'draft' | 'live' | 'ended';
      place: { kind: 'showroom' | 'plot' | 'convention'; name: string; slug: string | null };
      coins: number;
      clues: number;
      players: number;
      finishers: number;
      winners: Array<{ place: number; name: string; finishedAt: string }>;
      rewards: Array<{ kind: HuntRewardKind; paid: number; failed: number }>;
      rules: HuntRules;
      buildLink: string;
    }
  | {
      kind: 'pack_break';
      breakId: string;
      status: string;
      live: boolean;
      spots: number;
      spotsSold: number;
      hits: number;
      stage: { name: string; slug: string } | null;
    };

export class GamesResource {
  constructor(private http: HttpClient) {}

  /** Your results, newest first; meta carries your hunt coupons and your break hits. */
  myResults() {
    return this.http.request<{ data: GameResult[]; meta?: { unlocks?: HuntUnlock[]; hits?: BreakHit[] } }>({ method: 'GET', path: '/v1/games/results/mine' });
  }

  /** Scavenger hunts running now (optionally in one shop). */
  liveHunts(params: { place?: string } = {}) {
    const query: Record<string, string> = {};
    if (params.place) query.place = params.place;
    return this.http.request<ListGameHuntsResponse>({ method: 'GET', path: '/v1/games/hunts', query });
  }

  /** Your scavenger hunts: drafts waiting to be built in the World, live and ended. */
  myHunts() {
    return this.http.request<{ data: MyHunt[] }>({ method: 'GET', path: '/v1/games/hunts/mine' });
  }

  /** One of your hunts as the in-world builder sees it (read-only: coins are placed in the World). */
  huntBuild(id: string) {
    return this.http.request<{ data: HuntBuild }>({ method: 'GET', path: `/v1/games/hunts/${encodeURIComponent(id)}/build` });
  }

  /** The results of one of your metaverse events (scavenger hunt or pack break). */
  eventSummary(eventId: string) {
    return this.http.request<{ data: WorldEventSummary }>({ method: 'GET', path: `/v1/games/events/${encodeURIComponent(eventId)}/summary` });
  }

  /** Pack breaks staged on shop stages, live first then soonest. */
  upcomingBreaks() {
    return this.http.request<{ data: StagedBreak[] }>({ method: 'GET', path: '/v1/games/breaks/upcoming' });
  }

  /** Top ten per game, this week (Monday 00:00 UTC on) and all time. */
  leaderboards() {
    return this.http.request<{ data: Leaderboards }>({ method: 'GET', path: '/v1/games/leaderboards' });
  }
}
