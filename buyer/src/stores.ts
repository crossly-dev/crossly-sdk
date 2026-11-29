/**
 * A store's live listings, filtered the way its storefront "All items" is (docs/TRADE-PLATFORM.md §D5): tag,
 * category, text, sort and the program chips (`f`: group buys, rentals, wholesale, members-only, deals, auction,
 * live…; every flag must hold). Each card carries its program `badges`. Read only.
 */
import type { BuyerHttpClient } from './client.js';
import type { JsonObject } from './types.js';

export interface StoreListingsQuery {
  tag?: string;
  category?: string;
  sub?: string;
  q?: string;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'popular' | 'title';
  /** Program chips, e.g. `['group_buy_active', 'rentable']` (shared storefront-site LISTING_FILTER_FLAGS). */
  programs?: string[];
  limit?: number;
  offset?: number;
}

export class StoresResource {
  constructor(private http: BuyerHttpClient) {}

  /** A store's live listings by its slug, narrowed by tag / category / text / program chips. */
  listings(storeSlug: string, query: StoreListingsQuery = {}) {
    const { programs, ...rest } = query;
    return this.http.request<{ data: JsonObject[]; meta?: { total: number; limit: number; offset: number } }>({
      method: 'GET',
      path: `/v1/buyer/stores/${encodeURIComponent(storeSlug)}/listings`,
      query: { ...rest, f: programs?.length ? programs.join(',') : undefined },
    });
  }
}
