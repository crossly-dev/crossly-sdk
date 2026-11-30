// ── Catalogue ────────────────────────────────────────────────────────
//
// On the buyer client as `catalog` (moved from the seller SDK's flat
// `client.buyer.search()` / `getListing()` / ...). Requires
// `buyer:catalog:read`.
//
// These are the calls people otherwise get by scraping, so they are built for
// the traffic shape scraping produces:
//
//   - `search` paginates by opaque CURSOR. Page 500 costs what page 1 costs.
//     Do not parse a cursor; it is deliberately not a stable format.
//   - Responses carry ETags. Send `If-None-Match` and an unchanged page
//     answers 304 with no body.
//   - If you find yourself polling on a timer, use a MONITOR (`monitors`)
//     instead. It is cheaper for us by an enormous factor and lower-latency
//     for you.

import type { HttpClient } from './_shared.js';
import type {
  Availability,
  CatalogItem,
  CatalogSearchParams,
  FxRates,
  LandedCostQuote,
  ListingDetail,
  ListingShipping,
  SellerTrust,
} from './types.js';

export class CatalogResource {
  constructor(private http: HttpClient) {}

  /**
   * Search the catalogue.
   *
   * `meta.nextCursor` is the next page; absent when the walk is done.
   */
  search(params: CatalogSearchParams = {}) {
    return this.http.request<{ data: CatalogItem[]; meta?: { nextCursor: string | null } }>({
      method: 'GET',
      path: '/v1/buyer/catalog/search',
      query: params as Record<string, unknown>,
    });
  }

  /**
   * Seller at a glance: member since, completed sales, independent rating,
   * typical handling time, dispute rate, trust tier, badges, and `summary` —
   * the plain sentences the shop profile shows. Recorded facts only.
   */
  sellerTrust(username: string) {
    return this.http.request<{ data: SellerTrust }>({
      method: 'GET',
      path: `/v1/buyer/sellers/${encodeURIComponent(username)}/trust`,
    });
  }

  /** One listing, in full. Resolves even when sold or delisted. */
  getListing(slug: string) {
    return this.http.request<ListingDetail>({
      method: 'GET',
      path: `/v1/buyer/catalog/listings/${encodeURIComponent(slug)}`,
    });
  }

  /**
   * Is it buyable, and at what price.
   *
   * The cheapest call in the API, and the one to poll if you are going to
   * poll — one indexed row and an ETag. A monitor is still better.
   */
  availability(slug: string) {
    return this.http.request<Availability>({
      method: 'GET',
      path: `/v1/buyer/catalog/listings/${encodeURIComponent(slug)}/availability`,
    });
  }

  /**
   * Every shipping service (Standard / Expedited / international) the seller
   * offers to a destination, priced for `quantity`. `zip` is required for a
   * domestic quote. A service `id` is what checkout takes as `shippingServiceId`.
   */
  shipping(slug: string, params: { zip?: string; country?: string; quantity?: number } = {}) {
    return this.http.request<ListingShipping>({
      method: 'GET',
      path: `/v1/buyer/catalog/listings/${encodeURIComponent(slug)}/shipping`,
      query: params as Record<string, unknown>,
    });
  }

  /**
   * Import duties, taxes and fees to `country` (ISO-2), and whether checkout
   * charges them (DDP) or they are due on delivery (DDU). Throws a 503
   * (`missingEnv`) where landed-cost quoting is not configured.
   */
  landedCost(slug: string, params: { country: string; postalCode?: string; quantity?: number }) {
    return this.http.request<LandedCostQuote>({
      method: 'GET',
      path: `/v1/buyer/listings/${encodeURIComponent(slug)}/landed-cost`,
      query: params as Record<string, unknown>,
    });
  }

  /** Brands, categories and conditions that currently have stock. */
  facets() {
    return this.http.request<{
      brands: { value: string; count: number }[];
      conditions: { value: string; count: number }[];
      categories: { value: string; count: number }[];
    }>({ method: 'GET', path: '/v1/buyer/catalog/facets' });
  }

  /**
   * Display-only exchange rates: units of each currency per 1 USD, from the
   * European Central Bank's daily reference rates. For showing an
   * approximate price ("≈ €42.10") — every charge is in US dollars.
   */
  fxRates() {
    return this.http.request<FxRates>({
      method: 'GET',
      path: '/v1/buyer/catalog/fx',
    });
  }
}
