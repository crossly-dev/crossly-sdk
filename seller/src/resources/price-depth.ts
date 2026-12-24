import type { HttpClient } from './_shared.js';

/**
 * Price DEPTH (docs/PRICE-DATA-DEPTH.md): typed price series, metrics, current offers, sellers and canonical product facts
 * for one price product. Every price is an integer in CENTS; times are ISO-8601. Needs `analytics:read`. The shapes mirror
 * shared `constants/price-depth-reply.ts` (the SDK has zero deps, so the main ones are restated here; unions stay `string`).
 */
export type PriceDepthDays = 7 | 30 | 90 | 180 | 365 | 730 | 1095;

export interface PriceDepthTypedSeries {
  type: string;
  source: string;
  points: Array<{ t: string; priceCents: number; shippingCents: number | null; inStock: boolean | null }>;
  currentCents: number | null;
  lowestCents: number | null;
  highestCents: number | null;
  averageCents: number | null;
  lowestAt: string | null;
  highestAt: string | null;
}

export interface PriceDepthMetricSeries {
  metric: string;
  source: string;
  scope: string;
  points: Array<{ t: string; value: number }>;
  current: number | null;
  min: number | null;
  max: number | null;
  average: number | null;
}

export interface PriceDepthStats {
  windowDays: number;
  prices: Array<{
    type: string;
    source: string;
    lowestCents: number | null;
    highestCents: number | null;
    averageCents: number | null;
  }>;
  sales: {
    monthlyUnits: number | null;
    rankDropsPer30d: number | null;
    boughtPastMonth: number | null;
    basis: { source: string; scope: string } | null;
  };
  outOfStockPct: number | null;
  offerCountTrend: { first: number | null; last: number | null; change: number | null } | null;
  ratingTrend: { firstX10: number | null; lastX10: number | null; changeX10: number | null } | null;
}

export interface PriceDepth {
  productId: string;
  windowDays: number;
  generatedAt: string;
  typed: PriceDepthTypedSeries[];
  metrics: PriceDepthMetricSeries[];
  stats: PriceDepthStats;
}

export interface PriceSellerSummary {
  source: string;
  sellerKey: string;
  name: string;
  sellerId: string | null;
  /** Positive feedback percent, 0 to 100. */
  ratingPct: number | null;
  ratingCount: number | null;
  firstSeenAt: string;
  lastSeenAt: string;
}

export interface PriceOffer {
  id: string;
  productId: string;
  source: string;
  sellerKey: string;
  sellerName: string;
  condition: string;
  fulfillment: string;
  priceCents: number;
  shippingCents: number | null;
  totalCents: number;
  prime: boolean | null;
  buyBox: boolean;
  shipsFrom: string | null;
  quantity: number | null;
  firstSeenAt: string;
  lastSeenAt: string;
  seller: PriceSellerSummary | null;
}

export interface PriceOffers {
  productId: string;
  groups: Array<{ condition: string; fulfillment: string; lowestTotalCents: number; offers: PriceOffer[] }>;
  buyBox: PriceOffer | null;
  totalOffers: number;
  history: Array<{
    source: string;
    sellerKey: string;
    condition: string;
    points: Array<{ t: string; priceCents: number; shippingCents: number | null; buyBox: boolean }>;
  }>;
}

export interface PriceSellerProducts {
  data: Array<{
    productId: string;
    title: string;
    brand: string | null;
    imageUrl: string | null;
    condition: string;
    fulfillment: string;
    priceCents: number;
    shippingCents: number | null;
    buyBox: boolean;
    active: boolean;
    firstSeenAt: string;
    lastSeenAt: string;
  }>;
  meta: { seller: PriceSellerSummary; total: number; nextCursor: string | null };
}

/** One merged field: the winning value, its source, and what other sources said. */
export interface PriceFactField<T = unknown> {
  value: T;
  source: string;
  alternatives: Array<{ source: string; value: T }>;
}

export interface PriceFacts {
  productId: string;
  sources: string[];
  updatedAt: string | null;
  storeProductIds: Array<{ source: string; id: string; parentId: string | null }>;
  extra: Record<string, { value: string | number | boolean; source: string }>;
  /** brand, manufacturer, model, gtins, mpn, sku, categoryPath, images, bullets, description, ratingX10, ratingCount,
   * ratingBreakdown, color, size, material, weightGrams, dimensionsMm, releaseDate, listedSince, countryOfOrigin. */
  [field: string]: PriceFactField | unknown;
}

/** A listing-ready draft from the canonical facts (GET /v1/price-history/facts/lookup). Weights in grams, sizes in mm. */
export interface PriceListingDraft {
  productId: string;
  matchedBy: 'gtin' | 'mpn' | 'url';
  /** At most 80 characters. */
  title: string;
  brand: string | null;
  /** Bullets as "- " lines, a blank line, then the description. */
  description: string;
  images: string[];
  categoryPath: string[];
  weightGrams: number | null;
  dimensionsMm: { l: number; w: number; h: number } | null;
  condition: { suggested: string; basis: string };
  attributes: { color: string | null; size: string | null; material: string | null; countryOfOrigin: string | null };
  identifiers: { gtins: string[]; mpn: string | null; sku: string | null; model: string | null };
  /** Field name to the store id(s) it came from. */
  provenance: Record<string, string[]>;
  sources: string[];
  updatedAt: string | null;
}

/** Exactly one of: a barcode, a brand + MPN, or an https store product link. */
export type PriceListingLookup = { gtin: string } | { mpn: string; brand: string } | { url: string };

export interface PriceDepthExport {
  filename: string;
  format: 'csv' | 'ndjson';
  rowCount: number;
  /** More than 100 watched products: the rest were left out. */
  truncated: boolean;
  /** The file text. */
  content: string;
}

export class PriceDepthResource {
  constructor(private http: HttpClient) {}

  /** Typed + metric series and derived stats (lowest / highest / average, monthly sales estimate, out-of-stock %). */
  depth(productId: string, days: PriceDepthDays = 90) {
    return this.http.request<PriceDepth>({
      method: 'GET',
      path: '/v1/price-history/depth',
      query: { productId, days },
    });
  }

  /** Current offers by condition and fulfilment; `history: true` adds each offer's 90-day price history. */
  offers(productId: string, opts: { history?: boolean } = {}) {
    return this.http.request<PriceOffers>({
      method: 'GET',
      path: '/v1/price-history/offers',
      query: { productId, ...(opts.history ? { history: true } : {}) },
    });
  }

  /** Canonical product facts merged across stores, with provenance per field. */
  facts(productId: string) {
    return this.http.request<PriceFacts>({ method: 'GET', path: '/v1/price-history/facts', query: { productId } });
  }

  /** A listing-ready draft (title, description, images, category, weight, condition suggestion, ids) with provenance. 404 when Crossly has no data for the item yet. */
  listingDraft(lookup: PriceListingLookup) {
    return this.http.request<PriceListingDraft>({
      method: 'GET',
      path: '/v1/price-history/facts/lookup',
      query: { ...lookup },
    });
  }

  /** The depth data of YOUR watched products as CSV or NDJSON text (needs analytics:read). */
  exportDepth(opts: { format?: 'csv' | 'ndjson'; listId?: string; days?: PriceDepthDays } = {}) {
    return this.http.request<PriceDepthExport>({
      method: 'GET',
      path: '/v1/price-lists/export-depth',
      query: { ...opts },
    });
  }

  /** A public marketplace seller (`sellerKey` comes from an offer). */
  seller(source: string, sellerKey: string) {
    return this.http.request<{ seller: PriceSellerSummary; activeProducts: number; totalProducts: number }>({
      method: 'GET',
      path: `/v1/price-history/sellers/${encodeURIComponent(source)}/${encodeURIComponent(sellerKey)}`,
    });
  }

  /** Where a seller offers products (current price, first and last seen), paged with `meta.nextCursor`. */
  sellerProducts(
    source: string,
    sellerKey: string,
    opts: { limit?: number; cursor?: string; activeOnly?: boolean } = {},
  ) {
    return this.http.request<PriceSellerProducts>({
      method: 'GET',
      path: `/v1/price-history/sellers/${encodeURIComponent(source)}/${encodeURIComponent(sellerKey)}/products`,
      query: { ...opts },
    });
  }
}
