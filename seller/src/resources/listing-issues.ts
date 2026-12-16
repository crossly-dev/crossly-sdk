import type { HttpClient, IdempotencyOpts, JsonObject } from './_shared.js';

/**
 * What needs attention on a listing:
 *   sold_but_live       sold out, but still buyable on another marketplace
 *   partially_delisted  ended, but a marketplace still shows it live (a failed delist)
 *   qty_mismatch        a marketplace shows another quantity than the seller has
 *   price_drift         a marketplace price is more than 10% off what the price rules expect
 *   missing_sku         no SKU, on a store that requires one
 *   publish_failed      the last publish to a marketplace failed
 *   stale_sync          not health-checked on that marketplace for over 48 hours
 *   unlinked_live       imported and live, with no inventory item behind it
 *   platform_hidden     the marketplace hides it until the seller fixes it there (a policy problem); re-checked weekly
 *   ebay_multi_variation an eBay listing with variations held as one listing: eBay refuses its price/stock updates
 *                       until it is split into variations or set to one variation (ebayVariations / resolveEbayVariations)
 */
export type ListingIssueType =
  | 'sold_but_live'
  | 'partially_delisted'
  | 'qty_mismatch'
  | 'price_drift'
  | 'missing_sku'
  | 'publish_failed'
  | 'stale_sync'
  | 'unlinked_live'
  | 'platform_hidden'
  | 'ebay_multi_variation';

/** Each type's one fix. `add_sku` and `resolve_variations` need the seller (the API answers 400 `manual_fix`). */
export type ListingIssueFixVerb =
  | 'delist'
  | 'push_quantity'
  | 'apply_price'
  | 'add_sku'
  | 'retry_publish'
  | 'check_status'
  | 'link_inventory'
  | 'resolve_variations';

export interface ListingIssue {
  /** `<type>.<listingId>.<subject>`: what fix and dismiss take. */
  key: string;
  type: ListingIssueType;
  severity: 'danger' | 'warning' | 'info';
  listingId: string;
  listingTitle: string | null;
  listingImage: string | null;
  platform: string | null;
  accountSlot: number | null;
  platformListingDbId: string | null;
  platformListingUrl: string | null;
  reason: string;
  fix: { verb: ListingIssueFixVerb; label: string };
  listedQuantity?: number | null;
  expectedQuantity?: number | null;
  listedPrice?: number | null;
  suggestedPrice?: number | null;
  currency?: string | null;
  since: string | null;
}

export interface ListingIssueListOptions {
  type?: ListingIssueType | 'all';
  listingId?: string;
  page?: number;
  /** 1-100, default 25. */
  limit?: number;
}

export interface ListingIssueFixResult {
  key: string;
  verb: ListingIssueFixVerb | null;
  /** queued = sent to the marketplace; done = fixed now; cleared = nothing left to fix. */
  status: 'queued' | 'done' | 'cleared';
  message: string;
  bulkJobId?: string | null;
}

export interface ListingIssueDismissResult {
  key: string;
  /** ISO; null = for good. */
  until: string | null;
}

/** One variation of an eBay multi-variation listing. */
export interface EbayVariation {
  sku: string | null;
  /** { Size: 'M', Color: 'Red' } */
  specifics: Record<string, string>;
  label: string;
  price: number | null;
  currency: string | null;
  available: number;
  pictureUrl: string | null;
}

export interface EbayVariations {
  key: string;
  itemId: string;
  title: string | null;
  url: string | null;
  axes: Array<{ name: string; values: string[] }>;
  variations: EbayVariation[];
  /** Why a split cannot run (e.g. a variation without a SKU); null when it can. */
  splitBlockedReason: string | null;
}

export type EbayVariationsResolve = { action: 'split' } | { action: 'pick'; sku: string };

export interface EbayVariationsResolveResult {
  key: string;
  action: 'split' | 'pick';
  message: string;
  groupListingId?: string | null;
  sku?: string | null;
}

// ─── Listing issues ─────────────────────────────────────────────────────────
//
// The inventory-wide "needs attention" queue: every open issue with its one-click fix, plus dismiss for 7 / 30 days
// or for good.

export class ListingIssuesResource {
  constructor(private http: HttpClient) {}

  /**
   * Open issues, most severe first. Envelope: `{ data: ListingIssue[], meta: { pagination, counts } }`, counts = open
   * issues per type.
   */
  list(opts: ListingIssueListOptions = {}) {
    const query: Record<string, string> = {};
    for (const [k, v] of Object.entries(opts)) if (v !== undefined && v !== null) query[k] = String(v);
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/listings/issues',
      query: Object.keys(query).length > 0 ? query : undefined,
    });
  }

  /** Run one issue's fix. Envelope: `{ data: ListingIssueFixResult }`. */
  fix(key: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/listings/issues/${encodeURIComponent(key)}/fix`,
      body: {},
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Dismiss one issue for 7 or 30 days, or for good. Envelope: `{ data: ListingIssueDismissResult }`. */
  dismiss(key: string, days: 7 | 30 | 'forever', opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/listings/issues/${encodeURIComponent(key)}/dismiss`,
      body: { days },
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** An `ebay_multi_variation` issue's eBay variations, read live. Envelope: `{ data: EbayVariations }`. */
  ebayVariations(key: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/listings/issues/${encodeURIComponent(key)}/ebay-variations`,
    });
  }

  /**
   * Resolve an `ebay_multi_variation` issue: `{ action: 'split' }` (one option per eBay variation) or
   * `{ action: 'pick', sku }` (the listing is that variation). Envelope: `{ data: EbayVariationsResolveResult }`.
   */
  resolveEbayVariations(key: string, body: EbayVariationsResolve, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/listings/issues/${encodeURIComponent(key)}/ebay-variations`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
