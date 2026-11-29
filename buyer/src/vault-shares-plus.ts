import type { BuyerHttpClient } from './client.js';

// Vault Shares round 14 reads for buyers (VaultMarketsResource extends this):
// the drops calendar, theme baskets, a series' price history and your holder
// perks, auto-invest plans and gifts. Read only. Money is integer cents.

export interface BuyerShareDropItem {
  series: Record<string, unknown> & { id: string; code: string };
  drop: {
    dropAt: string | null; earlyOpensAt: string | null; myEarlyOpensAt: string | null; allocationMode: 'fcfs' | 'pro_rata' | 'lottery'; allocationText: string;
    perPersonCapShares: number | null; phase: 'announced' | 'early_access' | 'requests' | 'open' | 'closed'; countdownTo: string | null; countdownLabel: string | null;
    notifyMe: boolean; onWaitlist: boolean; priceNote: string;
  };
}

export interface BuyerShareBasket { id: string; slug: string; name: string; theme: string | null; description: string | null; imageUrl: string | null; liveMembers: number; followers: number }

export interface BuyerSharePriceHistory {
  seriesId: string; code: string; interval: '1h' | '1d' | '1w'; offeringPriceCents: number; lastPriceCents: number; changeSinceOfferingBps: number | null;
  candles: Array<{ t: string; open: number; high: number; low: number; close: number; shares: number; trades: number; notionalCents: number }>;
  appraisals: Array<{ id: string; cents: number; source: string; appraiser: string | null; appraisedAt: string }>;
  note: string;
}

export interface BuyerShareBasketDetail extends BuyerShareBasket { members: Array<Record<string, unknown>> }
export type BuyerSharePerks = Record<string, unknown>;
export interface BuyerShareRows { data: Array<Record<string, unknown>> }

export class VaultSharesPlusReads {
  constructor(protected http: BuyerHttpClient) {}

  /** Upcoming and open Vault Shares drops, with your Crossly One early access (never a better price). Requires `buyer:catalog:read`. */
  shareDrops(params: { limit?: number } = {}) {
    return this.http.request<{ data: BuyerShareDropItem[] }>({ method: 'GET', path: '/v1/buyer/vault-markets/shares/drops', query: params });
  }

  /** Theme baskets: model portfolios you would own directly, never a fund. Requires `buyer:catalog:read`. */
  shareBaskets() {
    return this.http.request<{ data: BuyerShareBasket[] }>({ method: 'GET', path: '/v1/buyer/vault-markets/shares/baskets' });
  }

  /** One theme basket (id or slug). Requires `buyer:catalog:read`. */
  shareBasket(idOrSlug: string) {
    return this.http.request<BuyerShareBasketDetail>({ method: 'GET', path: `/v1/buyer/vault-markets/shares/baskets/${encodeURIComponent(idOrSlug)}` });
  }

  /** A series' full price history and appraisals (display only). Requires `buyer:catalog:read`. */
  sharePriceHistory(seriesId: string, params: { interval?: '1h' | '1d' | '1w' } = {}) {
    return this.http.request<BuyerSharePriceHistory>({ method: 'GET', path: `/v1/buyer/vault-markets/shares/series/${encodeURIComponent(seriesId)}/history`, query: params });
  }

  /** Your holder perks on a series. Requires `buyer:orders:read`. */
  sharePerks(seriesId: string) {
    return this.http.request<BuyerSharePerks>({ method: 'GET', path: `/v1/buyer/vault-markets/shares/series/${encodeURIComponent(seriesId)}/perks` });
  }

  /** Your Vault Shares auto-invest plans. Requires `buyer:orders:read`. */
  shareAutoInvest() {
    return this.http.request<BuyerShareRows>({ method: 'GET', path: '/v1/buyer/vault-markets/shares/auto-invest' });
  }

  /** Vault Shares gifts you sent or were offered. Requires `buyer:orders:read`. */
  shareGifts() {
    return this.http.request<BuyerShareRows>({ method: 'GET', path: '/v1/buyer/vault-markets/shares/gifts' });
  }
}
