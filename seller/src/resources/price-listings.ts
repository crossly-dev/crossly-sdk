import type { HttpClient } from './_shared.js';

/**
 * Price LISTINGS (docs/PRICE-DATA-DEPTH.md "Listings"): brands, category best-seller / new-release / movers snapshots with
 * position changes, seller storefronts and a product's category rank history, read off store list pages. Every price is an
 * integer in CENTS; times are ISO-8601. Needs `analytics:read`. Mirrors shared `constants/price-listings-reply.ts`
 * (the SDK has zero deps, so the shapes are restated; unions stay `string`).
 */
export type PriceListingDays = 30 | 90 | 180 | 365;
export type PriceBrandSort = 'products' | 'avg_price' | 'name';
export type PriceRankedList = 'bestsellers' | 'new_releases' | 'movers' | 'most_wished';

export interface PriceSpread {
  count: number;
  minCents: number;
  maxCents: number;
  averageCents: number;
  medianCents: number;
  p25Cents: number;
  p75Cents: number;
  distribution: Array<{ fromCents: number; toCents: number; count: number }>;
}

export interface PriceBrandSummary {
  source: string;
  brandKey: string;
  name: string;
  productCount: number;
  averagePriceCents: number | null;
  averageRatingX10: number | null;
  lastSeenAt: string;
}

export interface PriceListingProduct {
  productId: string | null;
  source: string;
  storeProductId: string | null;
  url: string;
  title: string;
  imageUrl: string | null;
  priceCents: number | null;
  listPriceCents: number | null;
  ratingX10: number | null;
  ratingCount: number | null;
  sellerName: string | null;
  lastSeenAt: string;
}

export interface PriceBrandDetail {
  brand: PriceBrandSummary;
  stores: Array<{ source: string; productCount: number; averagePriceCents: number | null }>;
  prices: PriceSpread | null;
  products: PriceListingProduct[];
  productCountTrend: Array<{ t: string; count: number }>;
  averagePriceTrend: Array<{ t: string; averageCents: number | null; count: number }>;
}

export interface PriceCategoryNode {
  source: string;
  categoryKey: string;
  name: string;
  parentKey: string | null;
  depth: number;
  kinds: string[];
  productCount: number | null;
  lastSeenAt: string;
  children: PriceCategoryNode[];
}

export interface PriceRankedRow {
  position: number;
  previousPosition: number | null;
  /** previousPosition - position: positive = climbed; null for a new entry. */
  change: number | null;
  move: 'new' | 'up' | 'down' | 'same';
  productId: string | null;
  storeProductId: string | null;
  url: string;
  title: string;
  imageUrl: string | null;
  priceCents: number | null;
  ratingX10: number | null;
  ratingCount: number | null;
  badges: string[];
  streak: number;
}

export interface PriceCategorySnapshot {
  source: string;
  categoryKey: string;
  name: string;
  path: string[];
  kind: string;
  capturedAt: string | null;
  previousCapturedAt: string | null;
  rows: PriceRankedRow[];
  dropped: Array<{
    previousPosition: number;
    productId: string | null;
    storeProductId: string | null;
    url: string;
    title: string;
    imageUrl: string | null;
  }>;
  summary: {
    rows: number;
    newEntries: number;
    dropped: number;
    climbed: number;
    fell: number;
    unchanged: number;
    biggestClimb: number;
    biggestFall: number;
  };
  prices: PriceSpread | null;
  availableKinds: string[];
}

export interface PriceStorefront {
  source: string;
  sellerKey: string;
  name: string;
  capturedAt: string | null;
  total: number | null;
  products: PriceListingProduct[];
  prices: PriceSpread | null;
  history: Array<{ t: string; productCount: number | null; ratingPct: number | null; ratingCount: number | null }>;
  trend: { productCountChange: number | null; ratingPctChange: number | null };
}

export interface PriceCategoryRanks {
  productId: string;
  windowDays: number;
  series: Array<{
    source: string;
    categoryKey: string;
    categoryName: string;
    kind: string;
    points: Array<{ t: string; position: number }>;
    current: number | null;
    best: number | null;
    worst: number | null;
    average: number | null;
  }>;
}

export class PriceListingsResource {
  constructor(private http: HttpClient) {}

  /** Search and rank brands by product count, average price or name. The brands are `data`; `meta` echoes the query. */
  brands(opts: { q?: string; source?: string; sort?: PriceBrandSort; limit?: number } = {}) {
    return this.http.request<{
      data: PriceBrandSummary[];
      meta: { sort: PriceBrandSort; query: string | null; source: string | null };
    }>({ method: 'GET', path: '/v1/price-history/brands', query: { ...opts } });
  }

  /** One brand: products with current price, price distribution, stores, rating, product-count trend. */
  brand(key: string, opts: { source?: string; days?: PriceListingDays; limit?: number } = {}) {
    return this.http.request<PriceBrandDetail>({
      method: 'GET',
      path: `/v1/price-history/brands/${encodeURIComponent(key)}`,
      query: { ...opts },
    });
  }

  /** The category tree per store, nested by parent. */
  categories(opts: { source?: string } = {}) {
    return this.http.request<{ source: string | null; tree: PriceCategoryNode[]; total: number }>({
      method: 'GET',
      path: '/v1/price-history/categories',
      query: { ...opts },
    });
  }

  /** The latest ranked snapshot of a category with position changes against the previous one. */
  category(source: string, key: string, opts: { kind?: PriceRankedList } = {}) {
    return this.http.request<PriceCategorySnapshot>({
      method: 'GET',
      path: `/v1/price-history/categories/${encodeURIComponent(source)}/${encodeURIComponent(key)}`,
      query: { ...opts },
    });
  }

  /** A seller storefront: latest catalog snapshot plus product-count and rating history. */
  storefront(source: string, sellerKey: string, opts: { limit?: number } = {}) {
    return this.http.request<PriceStorefront>({
      method: 'GET',
      path: `/v1/price-history/sellers/${encodeURIComponent(source)}/${encodeURIComponent(sellerKey)}/storefront`,
      query: { ...opts },
    });
  }

  /** A product's position history in every ranked category list it appeared in. */
  categoryRanks(productId: string, days: PriceListingDays = 90) {
    return this.http.request<PriceCategoryRanks>({
      method: 'GET',
      path: '/v1/price-history/category-ranks',
      query: { productId, days },
    });
  }
}
