/** Customers (/v1/customers): split out of ./orders.ts, which re-exports it. */
import type { HttpClient, IdempotencyOpts, JsonObject, PaginationParams } from './_shared.js';
import type {
  BuyerPanel,
  CustomerDetail,
  CustomerFlags,
  CustomerListRow,
  CustomerProfileRefresh,
  SendCouponParams,
  SendCouponResult,
} from './customers-types.js';

// ─── Customers ──────────────────────────────────────────────────────────────

export class CustomersResource {
  constructor(private http: HttpClient) {}
  /**
   * Rows carry `avatarUrl`, `displayName` and `bestRating` alongside the totals. `totalSpent` is in your store
   * currency (each row's `currency`, repeated in `meta.currency` with the page's `meta.unconvertedSales`).
   */
  list(params: PaginationParams & { search?: string } = {}) {
    return this.http.request<
      { data: CustomerListRow[]; meta?: { currency?: string; unconvertedSales?: number } } & JsonObject
    >({
      method: 'GET',
      path: '/v1/customers',
      query: params,
    });
  }
  /** Recent orders + `profiles` (one per platform) + `stats` over ALL orders. */
  get(handle: string) {
    return this.http.request<CustomerDetail & JsonObject>({
      method: 'GET',
      path: `/v1/customers/${encodeURIComponent(handle)}`,
    });
  }
  /**
   * Re-read this buyer's profiles now on every platform they ordered on
   * (bypasses the 7-day freshness window). Asynchronous: returns what was
   * queued; read `get(handle).profiles` afterwards. Rate-limited per seller.
   */
  refreshProfile(handle: string, opts: IdempotencyOpts = {}) {
    return this.http.request<CustomerProfileRefresh>({
      method: 'POST',
      path: `/v1/customers/${encodeURIComponent(handle)}/refresh-profile`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Your private notes on this buyer ('' when none); works before their first order. Needs `customers:read`. */
  notes(handle: string) {
    return this.http.request<{ notes: string; updatedAt: string | null }>({
      method: 'GET',
      path: `/v1/customers/${encodeURIComponent(handle)}/notes`,
    });
  }
  /** Save your private notes on this buyer; an empty string clears them. Needs `customers:write`. */
  setNotes(handle: string, notes: string, opts: IdempotencyOpts = {}) {
    return this.http.request<{ notes: string; updatedAt: string | null }>({
      method: 'PUT',
      path: `/v1/customers/${encodeURIComponent(handle)}/notes`,
      body: { notes },
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * The buyer panel for one buyer: orders and spend across platforms, returns, disputes, last order, loyalty tier
   * and points, open offers, notes and flags. Answers for a buyer with no order yet. Needs `customers:read`.
   */
  resolve(params: { handle: string; platform?: string }) {
    return this.http.request<BuyerPanel>({
      method: 'GET',
      path: '/v1/customers/resolve',
      query: params,
    });
  }
  /** Flag this buyer VIP and/or Problem buyer (either flag; the other is kept). Needs `customers:write`. */
  setFlags(handle: string, flags: Partial<CustomerFlags>, opts: IdempotencyOpts = {}) {
    return this.http.request<CustomerFlags>({
      method: 'PUT',
      path: `/v1/customers/${encodeURIComponent(handle)}/flags`,
      body: flags,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * Make a single-use coupon for this buyer (`quick` % off, or a copy of `discountCodeId`) and, with
   * `conversationId`, send it as a reply in their thread. Needs `customers:write`.
   */
  sendCoupon(handle: string, params: SendCouponParams, opts: IdempotencyOpts = {}) {
    return this.http.request<SendCouponResult>({
      method: 'POST',
      path: `/v1/customers/${encodeURIComponent(handle)}/send-coupon`,
      body: params,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  bulkDelete(handles: string[], opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/customers/bulk-delete',
      body: { handles },
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * A CSV of the named customers. `total_spent` is in the store currency (each sale converted at its own day's
   * rate); the last column, `currency`, names it.
   */
  bulkExport(handles: string[], opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/customers/bulk-export',
      body: { handles },
      idempotencyKey: opts.idempotencyKey,
    });
  }
}

// ─── Reference (no auth — open data) ────────────────────────────────────────
