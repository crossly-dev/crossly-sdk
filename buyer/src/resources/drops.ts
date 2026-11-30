// ── Drops and lines in Crossly World, the buyer side ─────────────────
//
// On the buyer client as `drops`: join or leave a drop's line and read your
// entry. A drop opens with a published commitment to a secret seed and is drawn
// provably fairly at release; winners get a 15-minute checkout hold. Creating
// and running drops is `@crossly/sdk` `client.drops`.

import type { HttpClient } from './_shared.js';

export type DropOutcome = 'won' | 'waitlist' | 'expired' | 'claimed';

export interface MyDropEntry {
  entryId: string | null;
  joinedAt: string | null;
  inLine: boolean;
  place: number | null;
  drawRank: number | null;
  outcome: DropOutcome | null;
  holdExpiresAt: string | null;
  checkoutPath: string | null;
  eligible: boolean;
  ineligibleReason: string | null;
}

export class BuyerDropsResource {
  constructor(private http: HttpClient) {}

  /** Join a drop's line (one entry per account; same odds as in the world). */
  join(id: string) {
    return this.http.request<{ entryId: string; joined: boolean; me: MyDropEntry }>({ method: 'POST', path: `/v1/buyer/drops/${encodeURIComponent(id)}/join` });
  }

  /** Leave a drop's line before the draw. */
  leave(id: string) {
    return this.http.request<{ left: boolean }>({ method: 'DELETE', path: `/v1/buyer/drops/${encodeURIComponent(id)}/join` });
  }

  /** Your entry: outcome, and the checkout path while your hold is live. */
  me(id: string) {
    return this.http.request<{ me: MyDropEntry }>({ method: 'GET', path: `/v1/buyer/drops/${encodeURIComponent(id)}/me` });
  }
}
