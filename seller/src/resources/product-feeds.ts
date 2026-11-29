import type { HttpClient, JsonObject, IdempotencyOpts, StoreOpts } from './_shared.js';

/** `meta` is one catalogue feeding both Facebook Shops and Instagram Shopping. rss / json / csv are generic feeds. */
export type ProductFeedChannel = 'google' | 'meta' | 'tiktok' | 'pinterest' | 'bing' | 'snapchat' | 'rss' | 'json' | 'csv';
export type ProductFeedFormat = 'xml' | 'tsv' | 'csv' | 'atom' | 'json';

/** Which listings a feed carries. Empty = every listing live on the store's Crossly storefront. */
export interface ProductFeedFilters {
  /** Category names at any level (main, sub, leaf). */
  includeCategories?: string[];
  excludeCategories?: string[];
  includeBrands?: string[];
  excludeBrands?: string[];
  includeTags?: string[];
  excludeTags?: string[];
  includeListingIds?: string[];
  excludeListingIds?: string[];
  /** Price floor, in the FEED's currency (settings.currency, default USD). */
  minPrice?: number;
  /** Price ceiling, in the feed's currency. */
  maxPrice?: number;
  /** Keep sold-out listings as out_of_stock (default true). */
  includeOutOfStock?: boolean;
  /** At least this many in stock. */
  minQuantity?: number;
  /** Any of: in stock, out of stock, in a running sale. */
  statuses?: Array<'in_stock' | 'out_of_stock' | 'on_sale'>;
  conditions?: Array<'new' | 'used' | 'refurbished'>;
  /** Also live on (any of) these marketplaces, e.g. ["ebay"]. */
  onPlatforms?: string[];
  /** Not live on any of these marketplaces. */
  notOnPlatforms?: string[];
  /** Listed on the storefront in the last N days. */
  listedWithinDays?: number;
}

/** Where a feed column's value comes from. */
export type ProductFeedFieldRule =
  | { kind: 'field'; field: string }
  | { kind: 'constant'; value: string }
  /** `{title} – {brand}`: tokens are source fields. */
  | { kind: 'template'; template: string }
  | { kind: 'empty' };

export interface ProductFeedSettings {
  /** Brand sent for listings with none. */
  fallbackBrand?: string | null;
  /** Prefix on every item id (≤10 of A-Z a-z 0-9 - _). */
  idPrefix?: string | null;
  /** Column → where its value comes from (overrides the built-in mapping). */
  fieldMap?: Record<string, ProductFeedFieldRule>;
  /** google_product_category for listings with none. */
  defaultGoogleCategory?: string | null;
  /** Generic feeds (rss / json / csv): the columns to include, in order. */
  columns?: string[];
  /** ISO 4217 currency prices go out in (converted at the daily rate). Default USD. */
  currency?: string | null;
  /** ISO 3166 country the feed targets, e.g. "GB". */
  targetCountry?: string | null;
  /** Content language, e.g. "en" or "en-GB". */
  language?: string | null;
  /** Shipping rates sent per item (price in the feed's currency). */
  shipping?: Array<{ country: string; region?: string | null; service?: string | null; price: number }>;
  /** Which photo is the main image, how many extra, and whether to skip videos. */
  images?: { primaryIndex?: number; maxAdditional?: number; skipVideos?: boolean };
  /** UTM parameters added to every item link. */
  utm?: { enabled?: boolean; source?: string | null; medium?: string | null; campaign?: string | null; content?: string | null; term?: string | null };
  /** live = built on every fetch; scheduled = built at most once every N hours. */
  refresh?: { mode: 'live' } | { mode: 'scheduled'; everyHours: 1 | 3 | 6 | 12 | 24 };
  /** Default hours a rotated-out URL keeps answering (≤168). */
  rotationGraceHours?: number;
}

export interface ProductFeed {
  id: string;
  /** The store the feed belongs to. */
  storefrontId: string | null;
  channel: ProductFeedChannel;
  channelLabel: string;
  kind: 'marketplace' | 'generic';
  name: string;
  format: ProductFeedFormat;
  formats: ProductFeedFormat[];
  formatLabels: Partial<Record<ProductFeedFormat, string>>;
  enabled: boolean;
  /** The secret feed URL to paste into the channel. */
  url: string;
  urls: Partial<Record<ProductFeedFormat, string>>;
  destination: string;
  recommendedSchedule: string;
  filters: ProductFeedFilters;
  settings: ProductFeedSettings;
  tokenRotatedAt: string | null;
  /** While a rotated-out URL still answers, when it stops. */
  previousUrlExpiresAt: string | null;
  lastFetchedAt: string | null;
  lastFetchedBy: string | null;
  fetchCount: number;
  lastItemCount: number | null;
  lastStats: JsonObject | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductFeedCreate {
  channel: ProductFeedChannel;
  name?: string;
  format?: ProductFeedFormat;
  enabled?: boolean;
  filters?: ProductFeedFilters;
  settings?: ProductFeedSettings;
}

export interface ProductFeedUpdate {
  name?: string;
  format?: ProductFeedFormat;
  enabled?: boolean;
  filters?: ProductFeedFilters;
  settings?: ProductFeedSettings;
}

/** One listing's values for ONE feed (the listing itself is unchanged). */
export interface ProductFeedItemOverride {
  title?: string | null;
  description?: string | null;
  brand?: string | null;
  gtin?: string | null;
  mpn?: string | null;
  googleProductCategory?: string | null;
  condition?: 'new' | 'used' | 'refurbished' | null;
  customLabel0?: string | null;
  customLabel1?: string | null;
  customLabel2?: string | null;
  customLabel3?: string | null;
  customLabel4?: string | null;
}

export interface ProductFeedIssuesQuery {
  code?: string;
  severity?: 'error' | 'warning';
  /** nextCursor of the previous page. */
  after?: string;
  limit?: number;
}

export interface ProductFeedPreviewQuery {
  format?: ProductFeedFormat;
  after?: string;
  limit?: number;
}

export interface ProductFeedFetchesQuery {
  /** nextCursor of the previous page (an ISO time). */
  before?: string;
  limit?: number;
}

// ─── Hosted product feeds (per store: pass storefrontId, else the default store) ─

export class ProductFeedsResource {
  constructor(private http: HttpClient) {}

  /** List the store's feeds. Envelope `{ data, meta: { channels, store, issueLabels, … } }`. */
  list(opts: StoreOpts = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/product-feeds', storefrontId: opts.storefrontId });
  }
  /** One feed, with its store (domain) and scheduled copies. */
  get(id: string, opts: StoreOpts = {}) {
    return this.http.request<ProductFeed & JsonObject>({ method: 'GET', path: `/v1/product-feeds/${encodeURIComponent(id)}`, storefrontId: opts.storefrontId });
  }
  /** Per-item validation: `{ stats, scanned, truncated, items, sample, store, currency }`. */
  report(id: string, opts: StoreOpts = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: `/v1/product-feeds/${encodeURIComponent(id)}/report`, storefrontId: opts.storefrontId });
  }
  /** The flagged items, paged: `{ items, nextCursor, scanned }`. */
  issues(id: string, query: ProductFeedIssuesQuery = {}, opts: StoreOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/product-feeds/${encodeURIComponent(id)}/issues`,
      query: { ...query },
      storefrontId: opts.storefrontId,
    });
  }
  /** What the channel will read: `{ format, columns, rows, raw, nextCursor }`. */
  preview(id: string, query: ProductFeedPreviewQuery = {}, opts: StoreOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/product-feeds/${encodeURIComponent(id)}/preview`,
      query: { ...query },
      storefrontId: opts.storefrontId,
    });
  }
  /** Who fetched the feed and when: `{ fetches, nextCursor, byFetcher }`. */
  fetches(id: string, query: ProductFeedFetchesQuery = {}, opts: StoreOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/product-feeds/${encodeURIComponent(id)}/fetches`,
      query: { ...query },
      storefrontId: opts.storefrontId,
    });
  }
  create(body: ProductFeedCreate, opts: IdempotencyOpts & StoreOpts = {}) {
    return this.http.request<ProductFeed>({
      method: 'POST',
      path: '/v1/product-feeds',
      body,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }
  update(id: string, body: ProductFeedUpdate, opts: IdempotencyOpts & StoreOpts = {}) {
    return this.http.request<ProductFeed>({
      method: 'PATCH',
      path: `/v1/product-feeds/${encodeURIComponent(id)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }
  /** New secret URL; the old one keeps answering `graceHours` (default: the feed's setting; 0 = at once). */
  rotate(id: string, opts: IdempotencyOpts & StoreOpts & { graceHours?: number } = {}) {
    return this.http.request<ProductFeed>({
      method: 'POST',
      path: `/v1/product-feeds/${encodeURIComponent(id)}/rotate`,
      body: opts.graceHours === undefined ? {} : { graceHours: opts.graceHours },
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }
  /** End a rotation's grace window now. */
  revokePrevious(id: string, opts: IdempotencyOpts & StoreOpts = {}) {
    return this.http.request<ProductFeed>({
      method: 'POST',
      path: `/v1/product-feeds/${encodeURIComponent(id)}/revoke-previous`,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }
  /** Drop a scheduled feed's stored copy: the next fetch builds fresh. */
  refresh(id: string, opts: IdempotencyOpts & StoreOpts = {}) {
    return this.http.request<ProductFeed>({
      method: 'POST',
      path: `/v1/product-feeds/${encodeURIComponent(id)}/refresh`,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }
  /** The same feed as a new feed (own URL) in each of these stores: `{ created, skipped }`. */
  copy(id: string, storefrontIds: string[], opts: IdempotencyOpts & StoreOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/product-feeds/${encodeURIComponent(id)}/copy`,
      body: { storefrontIds },
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }
  /** The feed's per-item overrides: `{ overrides }`. */
  overrides(id: string, opts: StoreOpts = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: `/v1/product-feeds/${encodeURIComponent(id)}/items`, storefrontId: opts.storefrontId });
  }
  /** Set one listing's override in this feed; all fields empty removes it. */
  setOverride(id: string, listingId: string, body: ProductFeedItemOverride, opts: IdempotencyOpts & StoreOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PUT',
      path: `/v1/product-feeds/${encodeURIComponent(id)}/items/${encodeURIComponent(listingId)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }
  deleteOverride(id: string, listingId: string, opts: IdempotencyOpts & StoreOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/product-feeds/${encodeURIComponent(id)}/items/${encodeURIComponent(listingId)}`,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }
  delete(id: string, opts: IdempotencyOpts & StoreOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/product-feeds/${encodeURIComponent(id)}`,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }
}
