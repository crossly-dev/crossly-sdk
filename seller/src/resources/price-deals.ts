import type { HttpClient } from './_shared.js';

/**
 * Price deals feed, product finder and compare (docs/PRICE-HISTORY.md "Deals, finder, compare"). Every price is an integer
 * in CENTS. The catalog is shared public retail data; `watched` / `watchId` are your own. The shapes mirror api-catalog
 * `services/price-history/deals-request.ts` (the SDK has zero deps, so they are restated here).
 */
export type PriceDealWindow = '24h' | '7d' | '30d';
export type PriceDealSort = 'dropPct' | 'dropCents' | 'lowestEver' | 'newest';
export type PriceFinderSort = 'relevance' | 'priceAsc' | 'priceDesc' | 'dropPct' | 'newest';

export interface PriceDealsParams {
  /** Default 10. */
  minDropPct?: number;
  minPriceCents?: number;
  maxPriceCents?: number;
  category?: string;
  brand?: string;
  /** Platform id or host, e.g. `walmart`. */
  store?: string;
  inStockOnly?: boolean;
  sort?: PriceDealSort;
  /** Default `7d`. */
  window?: PriceDealWindow;
  /** 1 to 50, default 24. */
  limit?: number;
  cursor?: string;
}

export interface PriceProductsParams {
  q?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  store?: string;
  sort?: PriceFinderSort;
  limit?: number;
  cursor?: string;
}

export interface PriceDealRow {
  productId: string;
  title: string;
  brand: string | null;
  imageUrl: string | null;
  currentCents: number | null;
  previousCents: number | null;
  dropPct: number | null;
  dropCents: number | null;
  store: string | null;
  /** https only. */
  url: string | null;
  isLowestEver: boolean;
  isLowest90: boolean;
  observedAt: string | null;
  watched: boolean;
  watchId: string | null;
}

export interface PriceDealsList {
  data: PriceDealRow[];
  meta: { nextCursor: string | null };
}

export interface PriceCompareProduct {
  productId: string;
  title: string;
  brand: string | null;
  imageUrl: string | null;
  currentCents: number | null;
  lowestCents: number | null;
  averageCents: number | null;
  /** Aligned with the reply `days`. */
  values: Array<number | null>;
  /** The one currency this product's figures and `values` are in (ISO 4217). Absent = US dollars. */
  currency?: string;
  /**
   * Only when the compared products are in more than one currency: this product's line in the reply's
   * `chartCurrency`, aligned with `days`. Absent on such a reply = no rate today; chart it apart, in its own currency.
   */
  chartSeries?: Array<number | null>;
  /** On a mixed reply: true = `chartSeries` is `values` times `rate`; false = no rate today, no `chartSeries`. */
  converted?: boolean;
  /** Today's factor from this product's currency into `chartCurrency` (with `converted: true`). */
  rate?: number;
}

export interface PriceCompare {
  days: string[];
  windowDays: number;
  products: PriceCompareProduct[];
  /**
   * The currency of one shared chart axis: the products' own when they share one, else the currency every
   * `chartSeries` was converted into at today's rate. Never draw two currencies on one axis.
   */
  chartCurrency?: string;
}

/** What one store adapter tracks (GET /v1/price-store-fields). */
export interface PriceStoreCapabilities {
  typedPrices: string[];
  metrics: string[];
  offers: boolean;
  facts: string[];
  /** Store-specific extras: key -> what it means. */
  extras: Record<string, string>;
  /** What needs a click, a login or an app. */
  limits?: string[];
}

export interface PriceStoreFields {
  id: string;
  name: string;
  hosts: string[];
  capabilities: PriceStoreCapabilities;
}

export interface PriceStoreFieldsList {
  data: PriceStoreFields[];
  /** `generic` = the fallback every other site is read with. */
  meta: { generic: PriceStoreFields };
}

export class PriceDealsResource {
  constructor(private http: HttpClient) {}

  /** Deals feed: biggest retail drops now. Needs `analytics:read`. */
  deals(params: PriceDealsParams = {}) {
    return this.http.request<PriceDealsList>({ method: 'GET', path: '/v1/price-deals', query: { ...params } });
  }

  /** Product finder over the shared catalog (title, brand, model, barcode). Start tracking with `priceHistory.addWatch`. */
  searchProducts(params: PriceProductsParams) {
    return this.http.request<PriceDealsList>({ method: 'GET', path: '/v1/price-products', query: { ...params } });
  }

  /** Compare 1 to 4 products' best-retail series on one day axis. */
  compare(params: { ids: string[]; days?: number }) {
    return this.http.request<PriceCompare>({
      method: 'GET',
      path: '/v1/price-compare',
      query: { ids: params.ids.join(','), ...(params.days ? { days: params.days } : {}) },
    });
  }

  /** The price field catalog: what is tracked per store (typed prices, metrics, offers, facts, extras, limits). */
  storeFields() {
    return this.http.request<PriceStoreFieldsList>({ method: 'GET', path: '/v1/price-store-fields' });
  }
}
