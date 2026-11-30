import type { HttpClient } from './_shared.js';

/** What to score: listings by id, or a described item. At least one field. */
export interface MarketplaceFitInput {
  /** Up to 200 of your listing ids (their prices, per-platform overrides, category and brand). */
  listingIds?: string[];
  /** The item's master category (listings.category.main). */
  categoryId?: string;
  brand?: string;
  /** In major units (49.5 = $49.50). With listingIds, replaces their prices. */
  price?: number;
  /** Only these marketplaces. Default: every marketplace you are connected to. */
  platforms?: string[];
}

export interface MarketplaceFitRow {
  platform: string;
  /** What it would list at there (per-platform override, else your price rules), in cents. */
  listPriceCents: number | null;
  feeCents: number | null;
  /** listPrice − fee, in cents. */
  estNetCents: number | null;
  /** The marketplace's published fee table, your own take rate there, or the flat rate. */
  feeSource: 'schedule' | 'history' | 'flat' | null;
  medianDaysToSell: number | null;
  /** 30-day sell-through there, 0–1. */
  sellThrough: number | null;
  sampleSize: number;
  /** The category/brand had fewer than 5 sales there, so your overall figures were used. */
  estimated: boolean;
  /** 0–1, higher is better. */
  score: number | null;
  /** One of the top 3. */
  recommended: boolean;
  reason: string;
}

export interface MarketplaceFit {
  segment: { category: string | null; brand: string | null; priceCents: number | null; listings: number };
  lookbackDays: number;
  /** Best first. */
  rows: MarketplaceFitRow[];
  /** The top 3 platform ids, best first. */
  recommended: string[];
}

// ─── Marketplace fit (which marketplace suits an item, from your own results) ───

export class MarketplaceFitResource {
  constructor(private http: HttpClient) {}

  /**
   * Rank your marketplaces for listings (or a described item): est. net after the fee table and your price rules,
   * your median days to sell and sell-through there for that category/brand over the last year. Read-only; scope
   * `listings:read`.
   */
  get(input: MarketplaceFitInput) {
    return this.http.request<MarketplaceFit>({ method: 'POST', path: '/v1/listings/marketplace-fit', body: input });
  }
}
