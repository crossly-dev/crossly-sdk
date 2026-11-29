// ── Buyer: seller events (find, read, RSVP) ─────────────────────────
//
// Composed onto `BuyerResource` as `buyer.events`.

import type { HttpClient } from '../_shared.js';

export interface BuyerEventSummary {
  slug: string; kind: string; title: string; coverImageUrl: string | null;
  startsAt: string; endsAt: string | null; phase: 'upcoming' | 'live' | 'ended';
  locationType: string; goingCount: number;
  host: { username: string; displayName: string; avatarUrl: string | null } | null;
}

export interface BuyerEvent extends Omit<BuyerEventSummary, 'host'> {
  id: string; description: string | null; status: 'published' | 'cancelled';
  locationText: string | null; locationUrl: string | null;
  rsvpEnabled: boolean; capacity: number | null; interestedCount: number; spotsLeft: number | null;
  myRsvp: 'going' | 'interested' | null;
  host: BuyerEventSummary['host'];
  /** priceCents is integer CENTS. */
  listings: Array<{ slug: string; title: string; priceCents: number; thumbnail: string | null }>;
  liveShow: { id: string; title: string; status: string; scheduledAt: string } | null;
  dropRef: { type: 'brand' | 'line'; id: string } | null;
  promo: { code: string; label: string } | null;
}

/** Seller events. Needs `buyer:catalog:read`; RSVP needs `buyer:follows:write`. */
export class BuyerEventsResource {
  constructor(private readonly http: HttpClient) {}
  /** Upcoming and live events across Crossly, soonest first. */
  list() { return this.http.request<{ data: BuyerEventSummary[] }>({ method: 'GET', path: '/v1/buyer/events' }); }
  get(slug: string) { return this.http.request<{ data: BuyerEvent }>({ method: 'GET', path: `/v1/buyer/events/${encodeURIComponent(slug)}` }); }
  /** going (counts against capacity) or interested. */
  rsvp(slug: string, status: 'going' | 'interested' = 'going') { return this.http.request<{ data: { status: string } }>({ method: 'POST', path: `/v1/buyer/events/${encodeURIComponent(slug)}/rsvp`, body: { status } }); }
  cancelRsvp(slug: string) { return this.http.request<{ data: { ok: boolean } }>({ method: 'DELETE', path: `/v1/buyer/events/${encodeURIComponent(slug)}/rsvp` }); }
}
