// ── Cross-marketplace buyer features: the rest of the surface ────────
//
// On the buyer client as `fit`, `breaks`, `room` and `discoverMore`. Purchase
// extras and market bids can spend money, so they stay in the seller SDK.

import type { HttpClient } from './_shared.js';

type Ok = { data: { ok: boolean } };
/** A JSON object. Named so request generics carry no nested `>`. */
type Row = Record<string, unknown>;

/** Saved reference garments for fit comparison. */
export class BuyerFitResource {
  constructor(private http: HttpClient) {}

  vocabulary() {
    return this.http.request<{ data: Row }>({ method: 'GET', path: '/v1/buyer/fit/vocabulary' });
  }

  refs() {
    return this.http.request<{ data: Row[] }>({ method: 'GET', path: '/v1/buyer/fit/refs' });
  }

  addRef(input: { label: string; measurements: Record<string, unknown> }) {
    return this.http.request<{ data: { id: string } }>({ method: 'POST', path: '/v1/buyer/fit/refs', body: input });
  }

  removeRef(id: string) {
    return this.http.request<Ok>({ method: 'DELETE', path: `/v1/buyer/fit/refs/${encodeURIComponent(id)}` });
  }
}

/** Card breaks you are in. */
export class BuyerBreaksResource {
  constructor(private http: HttpClient) {}

  mine() {
    return this.http.request<{ data: Row[] }>({ method: 'GET', path: '/v1/buyer/breaks' });
  }

  get(id: string) {
    return this.http.request<{ data: Row | null }>({ method: 'GET', path: `/v1/buyer/breaks/${encodeURIComponent(id)}` });
  }

  /** Hold a pick-your-spot spot; buy it through checkout before `heldUntil`. */
  hold(id: string, spotId: string) {
    return this.http.request<{ data: { heldUntil: string; slug: string | null } }>({ method: 'POST', path: `/v1/buyer/breaks/${encodeURIComponent(id)}/spots/${encodeURIComponent(spotId)}/hold` });
  }

  release(id: string, spotId: string) {
    return this.http.request<Ok>({ method: 'DELETE', path: `/v1/buyer/breaks/${encodeURIComponent(id)}/spots/${encodeURIComponent(spotId)}/hold` });
  }
}

/** A shop-together room's board, members and chat. */
export class BuyerRoomResource {
  constructor(private http: HttpClient) {}

  get(code: string) {
    return this.http.request<{ data: Row | null }>({ method: 'GET', path: `/v1/buyer/together/${encodeURIComponent(code)}` });
  }

  join(code: string) {
    return this.http.request<{ data: Row }>({ method: 'POST', path: `/v1/buyer/together/${encodeURIComponent(code)}/join` });
  }

  leave(code: string) {
    return this.http.request<Ok>({ method: 'POST', path: `/v1/buyer/together/${encodeURIComponent(code)}/leave` });
  }

  removeItem(code: string, itemId: string) {
    return this.http.request<Ok>({ method: 'DELETE', path: `/v1/buyer/together/${encodeURIComponent(code)}/items/${encodeURIComponent(itemId)}` });
  }

  vote(code: string, itemId: string, vote: -1 | 0 | 1) {
    return this.http.request<Ok>({ method: 'POST', path: `/v1/buyer/together/${encodeURIComponent(code)}/items/${encodeURIComponent(itemId)}/vote`, body: { vote } });
  }

  say(code: string, body: string) {
    return this.http.request<Ok>({ method: 'POST', path: `/v1/buyer/together/${encodeURIComponent(code)}/messages`, body: { body } });
  }
}

/** Parties, the price guide and creator storefronts. Requires `buyer:catalog:read`. */
export class BuyerDiscoverMoreResource {
  constructor(private http: HttpClient) {}

  parties() {
    return this.http.request<{ data: Row[] }>({ method: 'GET', path: '/v1/buyer/parties' });
  }

  party(slug: string) {
    return this.http.request<{ data: Row }>({ method: 'GET', path: `/v1/buyer/parties/${encodeURIComponent(slug)}` });
  }

  partyListings(slug: string, limit?: number) {
    return this.http.request<{ data: Row[] }>({ method: 'GET', path: `/v1/buyer/parties/${encodeURIComponent(slug)}/listings`, query: { limit } });
  }

  /** The shop's browse filters (q, brand, category, condition, size, …); at least one. */
  priceGuide(filters: Record<string, string>) {
    return this.http.request<{ data: Row }>({ method: 'GET', path: '/v1/buyer/price-guide', query: filters });
  }

  creator(handle: string) {
    return this.http.request<{ data: Row }>({ method: 'GET', path: `/v1/buyer/creators/${encodeURIComponent(handle)}` });
  }

  /** A live stream's current auction; bidding stays in the seller SDK (it spends money). */
  streamAuction(streamId: string) {
    return this.http.request<{ data: { id: string; slug: string | null; minNextBidCents: number } | null }>({ method: 'GET', path: `/v1/buyer/live-streams/${encodeURIComponent(streamId)}/auction` });
  }
}
