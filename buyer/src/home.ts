/**
 * Your home in Crossly World (spec WD8): a home is for every player, so it is on the Buyer API. The same state the
 * Worlds app and crossly.net/shop/settings/home use; decorating is done in the world, this reads and manages it.
 * Scopes: `buyer:home:read` for the reads, `buyer:home:write` for the changes. Spends nothing. Your companion pets
 * live here too (earned, never sold).
 */
import type { BuyerHttpClient } from './client.js';
import type { JsonObject } from './types.js';

export type HomePrivacy = 'open' | 'friends' | 'locked';
export type HomeTheme = 'studio' | 'daylight' | 'storybook' | 'noir' | 'vitrine';

export interface HomeSettingsPatch {
  privacy?: HomePrivacy;
  theme?: HomeTheme;
  decor?: { wall?: string | null; floor?: string | null; mood?: string | null } | null;
  /** Visitors see the marks on your vault trophy wall. */
  vaultWallValues?: boolean;
}

export type PetKind = 'cat' | 'dog' | 'slab_bot';

export interface HomePet {
  kind: PetKind;
  name: string;
  blurb: string;
  owned: boolean;
  earnedAt: string | null;
  howToEarn: string;
  ways: Array<{ text: string; done: boolean }>;
  fromNft?: boolean;
}

export class HomeResource {
  constructor(private http: BuyerHttpClient) {}

  /** Your home (made on first read): privacy, theme, decor, layout, guestbook. */
  get() {
    return this.http.request<{ data: JsonObject }>({ method: 'GET', path: '/v1/buyer/home' });
  }

  /** Who may walk in, the lighting, decor, and whether visitors see your vault wall values. */
  update(patch: HomeSettingsPatch) {
    return this.http.request<{ data: JsonObject }>({ method: 'PATCH', path: '/v1/buyer/home', body: patch });
  }

  /** Replace the whole layout (checked against what you own). */
  setLayout(layout: JsonObject[]) {
    return this.http.request<{ data: JsonObject }>({ method: 'PUT', path: '/v1/buyer/home/layout', body: { layout } });
  }

  /** What you could place: your items and delivered furniture. */
  placeable() {
    return this.http.request<{ data: JsonObject }>({ method: 'GET', path: '/v1/buyer/home/placeable' });
  }

  /** Your co-builders. */
  builders() {
    return this.http.request<{ data: JsonObject[] }>({ method: 'GET', path: '/v1/buyer/home/builders' });
  }

  /** Set your co-builders: friends only, at most 4. */
  setBuilders(userIds: string[]) {
    return this.http.request<{ data: JsonObject[] }>({ method: 'PUT', path: '/v1/buyer/home/builders', body: { userIds } });
  }

  /** Hide a line from your guestbook. */
  hideGuestbookEntry(id: string) {
    return this.http.request<void>({ method: 'DELETE', path: `/v1/buyer/home/guestbook/${encodeURIComponent(id)}` });
  }

  /** Your companion pets: every pet, whether it is yours, how to earn it, and the one walking with you. */
  pets() {
    return this.http.request<{ data: { pets: HomePet[]; active: PetKind | null } }>({ method: 'GET', path: '/v1/buyer/home/pets' });
  }

  /** Walk one of your pets with you in the world, or none (null). Only a pet you have earned. */
  setActivePet(kind: PetKind | null) {
    return this.http.request<{ data: { active: PetKind | null } }>({ method: 'PUT', path: '/v1/buyer/home/pets/active', body: { kind } });
  }

  /** The homes you co-build. */
  building() {
    return this.http.request<{ data: JsonObject[] }>({ method: 'GET', path: '/v1/buyer/homes/building' });
  }
}
