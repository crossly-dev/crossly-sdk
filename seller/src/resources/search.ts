import type { HttpClient } from './_shared.js';

/**
 * Seller search: one query across the business (GET /v1/search). Mirrors the server contract in
 * packages/shared/src/seller-search.ts; the SDK carries its own copy because it has no workspace dependencies.
 */
export type SearchType =
  'inventory' | 'listings' | 'orders' | 'sales' | 'customers' | 'conversations' | 'offers' | 'shipments' | 'returns';

/** Why a hit matched (shown as a chip). */
export type SearchMatch =
  | 'id'
  | 'sku'
  | 'barcode'
  | 'order_id'
  | 'listing_id'
  | 'url'
  | 'tracking'
  | 'email'
  | 'buyer'
  | 'title'
  | 'brand'
  | 'text';

export interface SearchHit {
  type: SearchType;
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string | null;
  platforms: string[];
  status: string | null;
  amountCents: number | null;
  currency: string | null;
  at: string | null;
  matched: SearchMatch;
  /** In-app path on crossly.net. */
  href: string;
  /** 0–1, higher first: exact identifiers 1, prefixes ~0.8, fuzzy matches at most 0.7. */
  score: number;
}

export interface SearchGroup {
  type: SearchType;
  /** Total matches (capped at 1000), not just the hits returned. */
  total: number;
  hits: SearchHit[];
  seeAllHref: string;
}

export interface SearchParsed {
  text: string;
  types: SearchType[] | null;
  sku: string | null;
  orderId: string | null;
  buyer: string | null;
  tracking: string | null;
  status: string | null;
  platform: string | null;
}

export interface SearchResponse {
  query: string;
  parsed: SearchParsed;
  /** Groups with at least one hit, best first. Groups the token has no read scope for are left out. */
  groups: SearchGroup[];
  top: SearchHit | null;
  tookMs: number;
}

export interface SearchQueryParams {
  /** Free text and/or operators: `sku:ABC-1`, `order:123`, `buyer:jane`, `tracking:1Z…`, `in:orders`, `status:sold`, `platform:ebay`. */
  q: string;
  /** Only these groups. */
  types?: SearchType[];
  /** Hits per group (1–50, default 5). */
  limit?: number;
}

export class SearchResource {
  constructor(private http: HttpClient) {}

  /**
   * Search inventory, listings, orders, sales, customers, conversations, offers, shipments and returns at once.
   * An order number, tracking number, SKU, barcode, buyer email, marketplace listing id or pasted listing URL
   * comes back first.
   */
  query(params: SearchQueryParams) {
    return this.http.request<SearchResponse>({
      method: 'GET',
      path: '/v1/search',
      query: { q: params.q, types: params.types?.join(','), limit: params.limit },
    });
  }
}
