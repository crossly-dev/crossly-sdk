import type { HttpClient } from './_shared.js';

// ─── In-experience ads in Crossly Carnival (roadmap N3; docs/creator/05 §3.11) ───
//
// A game's creator designates ad surfaces in Studio (a part tagged `CrosslyAdSurface`,
// optional `AdFace` attribute) and turns ads on for the game (opt-in, default off).
// Sponsored Listings fill the surfaces, labelled "Ad", only for signed-in adults —
// never anyone under 18, never the game's own team — and the creator earns a published
// share of Crossly's ad revenue on charged clicks (only the part paid from earned CBX).
// A click is POST /public/shop/ads/click { token } (the Sponsored Listings click).
// Scopes: worlds:play (ads for the token's owner), worlds:monetize (settings), worlds:analytics (report).

export interface WorldsAdSlot {
  /** Signed ad token: send it to the click endpoint when the player taps the ad. */
  adToken: string;
  slug: string;
  title: string;
  thumbnail: string | null;
  priceCents: number;
  salePriceCents: number | null;
  sellerDisplayName: string | null;
}

export interface WorldsExperienceAds {
  /** Always "Ad": every surface shows it. */
  label: 'Ad';
  eligible: boolean;
  /** Why no ads are served to this player (null when eligible). */
  reason: string | null;
  /** Ask again after this long. */
  refreshAfterMs: number;
  slots: WorldsAdSlot[];
}

export interface WorldsAdSettings {
  experienceId: string;
  enabled: boolean;
  /** The creator's share of Crossly's ad revenue in force (bps of the revenue side). */
  shareBps: number;
  updatedAt: string | null;
}

export interface WorldsAdReportDay {
  day: string;
  impressions: number;
  clicks: number;
  chargedClicks: number;
  spendCents: number;
  earnedCents: number;
}

export interface WorldsAdReport {
  experienceId: string;
  days: number;
  enabled: boolean;
  shareBps: number;
  totals: Omit<WorldsAdReportDay, 'day'>;
  daily: WorldsAdReportDay[];
}

const e = encodeURIComponent;

export class WorldsAdsResource {
  constructor(private readonly http: HttpClient) {}

  /** The ads for a game's ad surfaces, for the token's owner (1–4 slots). */
  forExperience(id: string, slots?: number) {
    return this.http.request<{ data: WorldsExperienceAds }>({ method: 'GET', path: `/v1/worlds/experiences/${e(id)}/ads`, query: slots ? { slots } : undefined });
  }

  settings(id: string) {
    return this.http.request<{ data: WorldsAdSettings }>({ method: 'GET', path: `/v1/worlds/experiences/${e(id)}/ad-settings` });
  }

  /** Turn in-game ads on or off for a game (Starter+ plan). */
  setSettings(id: string, input: { enabled: boolean }) {
    return this.http.request<{ data: WorldsAdSettings }>({ method: 'PUT', path: `/v1/worlds/experiences/${e(id)}/ad-settings`, body: input });
  }

  report(id: string, days?: number) {
    return this.http.request<{ data: WorldsAdReport }>({ method: 'GET', path: `/v1/worlds/experiences/${e(id)}/ads/report`, query: days ? { days } : undefined });
  }
}
