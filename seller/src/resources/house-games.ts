import type { HttpClient } from './_shared.js';

// ─── House games that pay in market value, and the neighbourhood economy ────
//
// Pack Break deals five real catalogue pieces priced from the Crossly order
// book; pick the one worth the most. A win (here, or at the live Price Guess
// table) earns a fee-back coupon: Bucks paid out of the fee Crossly takes on
// your next market purchase, never more than a share of it. Free to play.
//
// Neighbourhood streets (Sneaker Row, Card District, Vintage Alley, Vinyl
// Lane) sell their plots to their top sellers only; a street's fund is the CBX
// property payments on its plots, and it unlocks street events.

export interface PackPull { skuId: string; name: string; imageUrl: string | null; category: string }
export interface PackBreak { id: string; pulls: PackPull[]; expiresAt: number }
export interface PackRevealPull extends PackPull { askCents: number; href: string }
export interface GameCoupon {
  id: string;
  game: string;
  valueCents: number;
  status: 'live' | 'redeemed' | 'expired';
  earnedAt: number;
  expiresAt: number;
  paidCents: number | null;
}
export interface PackReveal { id: string; picked: number; won: boolean; pulls: PackRevealPull[]; coupon: GameCoupon | null }
export interface NeighbourhoodClaim {
  neighbourhood: string;
  eligible: boolean;
  why: 'ok' | 'not-a-neighbourhood-seller' | 'no-sales' | 'outranked';
  rank: number | null;
  of: number;
  sales: number;
  topN: number;
  message: string;
}
export interface StreetFundNext { key: string; label: string; needCents: number }
export interface StreetFund { cents: number; windowDays: number; unlocked: string[]; next: StreetFundNext | null }

export class HouseGamesResource {
  constructor(private readonly http: HttpClient) {}

  /** Your open Pack Break, or a fresh one (no prices until you pick). */
  openPack() {
    return this.http.request<{ data: PackBreak }>({ method: 'POST', path: '/v1/games/pack-break' });
  }
  /** Pick the pull you think is worth the most (0-4): every price is revealed. */
  pickPack(packId: string, index: number) {
    return this.http.request<{ data: PackReveal }>({ method: 'POST', path: `/v1/games/pack-break/${encodeURIComponent(packId)}/pick`, body: { index } });
  }
  /** Your fee-back coupons. */
  coupons() {
    return this.http.request<{ data: GameCoupon[] }>({ method: 'GET', path: '/v1/games/coupons' });
  }
  /** Whether you may claim a plot on a neighbourhood street, and why not. */
  neighbourhoodClaim(slug: string) {
    return this.http.request<{ data: NeighbourhoodClaim }>({ method: 'GET', path: `/v1/world/neighbourhoods/${encodeURIComponent(slug)}/claim` });
  }
  /** A street's fund and the street events it unlocked. */
  streetFund(slug: string) {
    return this.http.request<{ data: StreetFund }>({ method: 'GET', path: `/v1/world/streets/${encodeURIComponent(slug)}/fund` });
  }
}
