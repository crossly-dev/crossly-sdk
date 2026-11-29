import type { HttpClient } from './_shared.js';
import type { UpdateWorldBadgeProfileResponse } from '../generated/api-types.js';

// ─── Crossly Carnival badges (BadgeService, docs/creator/03 §5; 06 §11) ────
//
// A game's badges are defined here (or in Carnival Studio → Games → Badges) and awarded by the
// game's SERVER scripts with BadgeService.AwardBadge(player, badgeId) — there is no REST award.
// Each player holds a badge once. Badges are never deleted (players keep what they earned):
// turn one off instead. Icons are png uploads (worldInteractive asset upload, kind png) shown
// once a person approved them. Scopes: worlds:read / worlds:write (+ a Starter plan) for a
// game's badges, worlds:read | world:read for public reads, worlds:play for your own.

export type WorldsBadgeIconState = 'none' | 'pending' | 'approved' | 'rejected';

export interface WorldsBadge {
  id: string;
  experienceId: string;
  name: string;
  description: string;
  /** The approved icon (a same-origin path), else null. */
  iconUrl: string | null;
  iconState: WorldsBadgeIconState;
  /** Why the icon was rejected. */
  iconNote: string | null;
  /** A short-lived link to the icon while it waits for review (yours only). */
  iconPreviewUrl: string | null;
  enabled: boolean;
  awardedCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface WorldsBadgeLimits {
  maxPerExperience: number;
  nameMax: number;
  descriptionMax: number;
  awardBase: number;
  awardPerPlayer: number;
  awardPerExperience: number;
  readBase: number;
  readPerPlayer: number;
  checkMax: number;
}

export interface WorldsBadgeList {
  badges: WorldsBadge[];
  /** Players who ever joined the game (the rarity denominator). */
  players: number;
  limits: WorldsBadgeLimits;
}

export interface WorldsBadgeInput {
  name: string;
  description?: string;
  /** The sha256 a png upload answered; null removes the icon. */
  iconSha256?: string | null;
  enabled?: boolean;
}

export interface WorldsPublicBadge {
  id: string;
  name: string;
  description: string;
  iconUrl: string | null;
  awardedCount: number;
  rarityPercent: number | null;
  /** Freebie, Cake walk, Easy, Moderate, Challenging, Hard, Extreme, Insane, Impossible — or New. */
  rarity: string;
  /** When you earned it (signed in), else null. */
  earnedAt: string | null;
  createdAt: string;
}

export interface WorldsGameBadges {
  items: WorldsPublicBadge[];
  players: number;
  /** How many of them you hold. */
  earned: number;
}

export interface WorldsHeldBadge {
  id: string;
  name: string;
  description: string;
  iconUrl: string | null;
  earnedAt: string;
  game: { experienceId: string; key: string; name: string; href: string };
}

export class WorldsBadgesResource {
  constructor(private readonly http: HttpClient) {}

  /** A game's badges (yours, or one you collaborate on), with the player count and limits. */
  list(experienceId: string) {
    return this.http.request<{ data: WorldsBadgeList }>({ method: 'GET', path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/badges` });
  }

  /** Add a badge (≤ 100 per game). Scripts award it with BadgeService.AwardBadge(player, badge.id). */
  create(experienceId: string, input: WorldsBadgeInput) {
    return this.http.request<{ data: WorldsBadge }>({ method: 'POST', path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/badges`, body: input });
  }

  /** Edit a badge, or turn it off (`enabled: false`). Its id never changes. */
  update(experienceId: string, badgeId: string, patch: Partial<WorldsBadgeInput>) {
    return this.http.request<{ data: WorldsBadge }>({ method: 'PATCH', path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/badges/${encodeURIComponent(badgeId)}`, body: patch });
  }

  /** A game's badges as players see them (rarity, and when you earned each). `game` = experience id or key. */
  forGame(game: string) {
    return this.http.request<{ data: WorldsGameBadges }>({ method: 'GET', path: `/v1/worlds/games/${encodeURIComponent(game)}/badges` });
  }

  /** The badges a person shows on their person page (empty unless they switched it on). */
  ofPlayer(username: string) {
    return this.http.request<{ data: { shown: boolean; items: WorldsHeldBadge[] } }>({ method: 'GET', path: `/v1/worlds/players/${encodeURIComponent(username)}/badges` });
  }

  /** Every badge you hold, and whether your person page shows them. */
  mine() {
    return this.http.request<{ data: { showOnProfile: boolean; items: WorldsHeldBadge[] } }>({ method: 'GET', path: '/v1/worlds/badges/mine' });
  }

  /** Show (or hide) your game badges on your person page. */
  setProfileDisplay(show: boolean) {
    return this.http.request<UpdateWorldBadgeProfileResponse>({ method: 'PUT', path: '/v1/worlds/badges/profile', body: { show } });
  }
}
