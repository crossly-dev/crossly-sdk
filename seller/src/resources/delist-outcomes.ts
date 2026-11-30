import type { HttpClient, JsonObject, IdempotencyOpts } from './_shared.js';

/**
 * What happened to a sold item on one other marketplace:
 *   delisted          the listing came down after the sale
 *   delisted_after_offer_cancel  it came down after a pending buyer offer that blocked the delist was cancelled
 *   qty_decremented   stock remains, so the marketplace's quantity was lowered instead
 *   not_listed        the item was not live there when it sold
 *   already_delisted  the listing was already gone there
 *   disabled_by_policy the seller's sale rules say "record only", so it was left up
 *   failed_connection the marketplace connection has expired (reconnect re-sends it)
 *   failed_unexpected the marketplace refused the delist (retry it)
 *   pending           the delist was sent and waits for the marketplace
 */
export type DelistOutcomeCode =
  | 'delisted'
  | 'delisted_after_offer_cancel'
  | 'qty_decremented'
  | 'not_listed'
  | 'already_delisted'
  | 'disabled_by_policy'
  | 'failed_connection'
  | 'failed_unexpected'
  | 'pending';

/** Sale-level filter: any failure, anything still pending, or all settled. */
export type DelistOutcomeStatus = 'all' | 'failed' | 'pending' | 'done';

export interface DelistOutcome {
  id: string;
  platform: string;
  accountSlot: number;
  code: DelistOutcomeCode;
  /** When the outcome last changed (ISO). */
  at: string;
  error: string | null;
  platformListingDbId: string | null;
  /** How many times the delist was sent for this sale. */
  attempt: number;
}

export interface DelistSale {
  saleId: string;
  listingId: string;
  listingTitle: string | null;
  listingImage: string | null;
  /** The marketplace the item sold on. */
  soldOn: string;
  detectedAt: string;
  qtySold: number;
  qtyRemaining: number | null;
  outcomes: DelistOutcome[];
}

export interface DelistRetryResult {
  saleId: string;
  platform: string;
  /** `pending` = sent again; `already_delisted` = no longer live there, nothing sent. */
  code: DelistOutcomeCode;
  message: string;
}

export interface DelistOutcomeListOptions {
  /** Only sales from this time on (ISO); default the last 60 days, kept 90. */
  from?: string;
  status?: DelistOutcomeStatus;
  /** Only this listing's sales. */
  listingId?: string;
  page?: number;
  /** 1-100, default 25. */
  limit?: number;
}

export interface DelistRetryInput {
  platform: string;
  /** The account on that marketplace, when the seller has several. */
  accountSlot?: number;
}

// ─── Delist outcomes ────────────────────────────────────────────────────────
//
// Per sale, what happened on every other marketplace the item was on: delisted, quantity lowered, already gone,
// left up by the seller's rules, or failed (connection expired / refused) with a retry. The guard against double
// sales.

export class DelistOutcomesResource {
  constructor(private http: HttpClient) {}

  /**
   * Sales newest first, each with its per-marketplace outcomes. Envelope:
   * `{ data: DelistSale[], meta: { pagination: { page, limit, total } } }`.
   */
  list(opts: DelistOutcomeListOptions = {}) {
    const query: Record<string, string> = {};
    for (const [k, v] of Object.entries(opts)) if (v !== undefined && v !== null) query[k] = String(v);
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/listings/delist-outcomes',
      query: Object.keys(query).length > 0 ? query : undefined,
    });
  }

  /**
   * Send one sale's failed delist again. Envelope: `{ data: DelistRetryResult }`. 404 without that outcome, 409 when
   * it did not fail.
   */
  retry(saleId: string, body: DelistRetryInput, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/listings/delist-outcomes/${encodeURIComponent(saleId)}/retry`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
