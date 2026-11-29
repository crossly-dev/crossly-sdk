/**
 * Loyalty clubs, typed (docs/TRADE-PLATFORM.md §D4 "Buyer side"): the clubs you are in with the tier you hold,
 * progress to the next tier and how to reach it, the typed perks you hold now, and your history; one seller's club
 * with its join mode; join and leave. Your points history (E2) and the rewards shelf, where you spend points on typed
 * perks (E3). Spends points, never money.
 */
import type { BuyerHttpClient } from './client.js';
import type { JsonObject } from './types.js';

const enc = encodeURIComponent;

export class LoyaltyResource {
  constructor(private http: BuyerHttpClient) {}

  /** Your clubs: tier, progress (`next.progressPct`, `next.how`), the typed perks you hold, recent history. */
  clubs() {
    return this.http.request<{ data: JsonObject[] }>({ method: 'GET', path: '/v1/buyer/loyalty' });
  }

  /** One seller's club (tiers with their typed perks, join mode, your standing). `data` is null when they run none. */
  forSeller(sellerUserId: string) {
    return this.http.request<{ data: JsonObject | null }>({ method: 'GET', path: `/v1/buyer/sellers/${enc(sellerUserId)}/loyalty` });
  }

  /** Join a seller's club (invite-only clubs take invited buyers only). Your tier and its perks are granted at once. */
  join(sellerUserId: string) {
    return this.http.request<{ data: JsonObject | null }>({ method: 'POST', path: `/v1/buyer/sellers/${enc(sellerUserId)}/loyalty/join`, body: {} });
  }

  /** Leave a seller's club. */
  leave(sellerUserId: string) {
    return this.http.request<{ data: { ok: boolean } }>({ method: 'DELETE', path: `/v1/buyer/sellers/${enc(sellerUserId)}/loyalty/join` });
  }

  /** Your points history at a club: purchases, hunts, event check-ins, photo reviews, group buys, rewards redeemed. */
  points(clubId: string) {
    return this.http.request<{ data: Array<{ id: string; source: string; points: number; line: string; at: string }> }>({ method: 'GET', path: `/v1/buyer/loyalty/${enc(clubId)}/points` });
  }

  /** A club's rewards shelf: cost in points, whether you can redeem each (and why not), stock left, what you redeemed. */
  rewards(clubId: string) {
    return this.http.request<{ data: JsonObject }>({ method: 'GET', path: `/v1/buyer/loyalty/${enc(clubId)}/rewards` });
  }

  /**
   * Spend points on a reward. The idempotency key is required: a retry with the same key answers the same redemption
   * and never spends twice. A price reward answers a single-use `code` for checkout.
   */
  redeem(clubId: string, rewardId: string, idempotencyKey: string) {
    return this.http.request<{ data: JsonObject }>({ method: 'POST', path: `/v1/buyer/loyalty/${enc(clubId)}/rewards/${enc(rewardId)}/redeem`, body: {}, idempotencyKey });
  }
}
