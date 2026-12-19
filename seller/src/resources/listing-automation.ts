import type { HttpClient, JsonObject, IdempotencyOpts } from './_shared.js';

/** What a one-click bulk automation does. */
export type ListingAutomationVerb = 'offer_likers' | 'share' | 'relist' | 'price_drop' | 'bump' | 'share_party' | 'follow_back' | 'like_back';

export interface OfferLikersAutomationParams {
  /** Percent off the base price (1-90); or `amountCents`. */
  percent?: number;
  amountCents?: number;
  /** Take the discount from the price now (default) or the listing's first price. */
  base?: 'current' | 'original';
  shippingDiscount?: boolean;
  /** A note to buyers where the marketplace carries one (eBay watchers), up to 250 characters. */
  message?: string;
  platforms?: string[];
}

export interface PriceDropAutomationParams {
  percent?: number;
  amountCents?: number;
  /** Never below this price, in cents. */
  floorCents?: number;
  platforms?: string[];
}

export type ListingAutomationInput =
  | { verb: 'offer_likers'; listingIds: string[]; params: OfferLikersAutomationParams; filters?: JsonObject }
  | { verb: 'share'; listingIds: string[]; params?: { platforms?: string[] }; filters?: JsonObject }
  | { verb: 'relist'; listingIds: string[]; params?: { platforms?: string[]; minAgeDays?: number }; filters?: JsonObject }
  | { verb: 'price_drop'; listingIds: string[]; params: PriceDropAutomationParams; filters?: JsonObject }
  | { verb: 'bump'; listingIds: string[]; params?: { platforms?: string[] }; filters?: JsonObject }
  | { verb: 'share_party'; listingIds: string[]; params?: { platforms?: string[]; partyId?: string }; filters?: JsonObject }
  | { verb: 'follow_back'; listingIds: string[]; params?: { platforms?: string[]; max?: number }; filters?: JsonObject }
  | { verb: 'like_back'; listingIds: string[]; params?: { platforms?: string[]; maxPerListing?: number; cooldownDays?: number }; filters?: JsonObject };

// ─── One-click bulk automations ─────────────────────────────────────────────
//
// Send offers to likers and watchers, share now, smart relist and price drop on a selection, each run as a
// workflow run the seller sees in Automation run history. Each marketplace's offer rules (minimum discount,
// cooldown, offers per listing, fixed-price only) and the seller's offer floor decide which listings are eligible.

export class ListingAutomationResource {
  constructor(private http: HttpClient) {}

  /**
   * Which listings are eligible and why the others are skipped; changes nothing.
   * Envelope: `{ data: { verb, eligible, skipped, skippedWhy, rows } }`.
   */
  preview(body: ListingAutomationInput) {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/listings/bulk-automation/preview', body });
  }

  /** Run it on the eligible listings. Envelope: `{ data: { …preview, runs: [{ runId, workflowId, items }] } }`. */
  run(body: ListingAutomationInput, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/listings/bulk-automation',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
