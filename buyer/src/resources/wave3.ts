// ── Buyer wave 3: price match + price protection, videos, registries ─
//
// On the buyer client as `pricing`, `videos` and `registries`. Layaways and
// rentals take payments, so they stay in the seller SDK.

import type { HttpClient } from './_shared.js';

export interface ListingPrice {
  priceCents: number;
  /** Set when the price was lowered to the seller's own cheaper copy elsewhere. */
  priceMatch: { listPriceCents: number; platform: string; /** Display name, e.g. "Alias (GOAT & Stadium Goods)". */ platformName?: string } | null;
  /** The other marketplaces it is live on — it is never cheaper on any of them. */
  lowestAnywhere: { platforms: string[]; /** Display names, in the same order as `platforms`. */ platformNames?: string[] } | null;
  priceProtectionDays: number | null;
  /** Against real sales of the same catalog item in the same condition (180 days); null until 3+ sales from 2+ sellers. */
  priceCheck: PriceCheck | null;
}
export interface PriceCheck { verdict: 'great' | 'good' | 'fair' | 'high'; medianCents: number; lowCents: number; highCents: number; sales: number; days: number; lastSoldAt: string }
export interface PriceProtection { until: string; active: boolean; creditedCents: number }

/** The price you'd pay and the protection after you pay. Needs `buyer:catalog:read` / `buyer:orders:read`. */
export class BuyerPricingResource {
  constructor(private readonly http: HttpClient) {}
  /** Today's price for a listing, own-price matched, and where else it's live. */
  price(slug: string) { return this.http.request<{ data: ListingPrice }>({ method: 'GET', path: `/v1/buyer/catalog/listings/${encodeURIComponent(slug)}/price` }); }
  /** An order's price protection: until when, and what it has credited to your Bucks. */
  protection(orderId: string) { return this.http.request<{ data: PriceProtection | null }>({ method: 'GET', path: `/v1/buyer/orders/${encodeURIComponent(orderId)}/price-protection` }); }
}

export interface VideoRequest { id: string; slug: string | null; title: string; imageUrl: string | null; note: string | null; status: 'open' | 'answered' | 'declined'; videoUrl: string | null; sellerNote: string | null; answeredAt: string | null; createdAt: string }
export interface ListingVideo { id: string; videoUrl: string; question: string | null; sellerNote: string | null; answeredAt: string }

/** Ask a seller for a video of an item; read the answers. Asking needs `buyer:activity:write`. Composed as `videos`. */
export class BuyerVideoRequestsResource {
  constructor(private readonly http: HttpClient) {}
  request(slug: string, note?: string) { return this.http.request<{ data: VideoRequest }>({ method: 'POST', path: `/v1/buyer/catalog/listings/${encodeURIComponent(slug)}/video-requests`, body: { note } }); }
  forListing(slug: string) { return this.http.request<{ data: ListingVideo[] }>({ method: 'GET', path: `/v1/buyer/catalog/listings/${encodeURIComponent(slug)}/videos` }); }
  mine() { return this.http.request<{ data: VideoRequest[] }>({ method: 'GET', path: '/v1/buyer/video-requests' }); }
}

export type RegistryKind = 'wedding' | 'baby' | 'birthday' | 'housewarming' | 'graduation' | 'other';
export interface RegistryItem { platformListingId: string; slug: string | null; title: string; note: string | null; priceCents: number; imageUrl: string | null; available: boolean; desired: number; purchased: number; remaining: number }
export interface Registry { id: string; title: string; kind: RegistryKind; eventDate: string | null; message: string | null; registrantName: string; token: string; mine: boolean; canShip: boolean; wishlistId?: string; shipAddressId?: string | null; items: RegistryItem[] }
export interface RegistryRow { id: string; wishlistId: string; title: string; kind: RegistryKind; eventDate: string | null; token: string; hasShipAddress: boolean; itemCount: number }
export interface RegistryHit { token: string; title: string; kind: RegistryKind; eventDate: string | null; registrantName: string }
export interface RegistryGift { id: string; itemTitle: string; quantity: number; giverName: string; message: string | null; thanked: boolean; createdAt: string }
export interface RegistryInput { title?: string; kind?: RegistryKind; eventDate?: string | null; message?: string | null; shipAddressId?: string | null }

/** Gift registries: a wishlist with an occasion and a hidden ship-to. Needs `buyer:wishlist:*`. Composed as `registries`. */
export class BuyerRegistriesResource {
  constructor(private readonly http: HttpClient) {}
  list() { return this.http.request<{ data: RegistryRow[] }>({ method: 'GET', path: '/v1/buyer/registries' }); }
  create(input: RegistryInput) { return this.http.request<{ data: RegistryRow }>({ method: 'POST', path: '/v1/buyer/registries', body: input }); }
  search(q: string) { return this.http.request<{ data: RegistryHit[] }>({ method: 'GET', path: '/v1/buyer/registries/search', query: { q } }); }
  get(id: string) { return this.http.request<{ data: Registry }>({ method: 'GET', path: `/v1/buyer/registries/${encodeURIComponent(id)}` }); }
  update(id: string, input: RegistryInput) { return this.http.request<{ data: Registry }>({ method: 'PATCH', path: `/v1/buyer/registries/${encodeURIComponent(id)}`, body: input }); }
  delete(id: string) { return this.http.request<{ data: { ok: boolean } }>({ method: 'DELETE', path: `/v1/buyer/registries/${encodeURIComponent(id)}` }); }
  setDesired(id: string, platformListingId: string, desired: number) { return this.http.request<{ data: { platformListingId: string; desiredQty: number } }>({ method: 'PUT', path: `/v1/buyer/registries/${encodeURIComponent(id)}/items/${encodeURIComponent(platformListingId)}`, body: { desired } }); }
  gifts(id: string) { return this.http.request<{ data: RegistryGift[] }>({ method: 'GET', path: `/v1/buyer/registries/${encodeURIComponent(id)}/gifts` }); }
  markThanked(id: string, giftId: string, thanked = true) { return this.http.request<{ data: { id: string; thanked: boolean } }>({ method: 'POST', path: `/v1/buyer/registries/${encodeURIComponent(id)}/gifts/${encodeURIComponent(giftId)}/thanked`, body: { thanked } }); }
  /** A registry as a guest sees it. Price a gift off it with POST /v1/buyer/cart/quote { registryToken }; the shop checkout takes the same token. */
  byToken(token: string) { return this.http.request<{ data: Registry }>({ method: 'GET', path: `/v1/buyer/registry/${encodeURIComponent(token)}` }); }
}
