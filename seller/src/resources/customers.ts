/** Customers (/v1/customers): split out of ./orders.ts, which re-exports it. */
import type { HttpClient, IdempotencyOpts, JsonObject, PaginationParams } from './_shared.js';
import type { CustomerDetail, CustomerListRow, CustomerProfileRefresh } from './customers-types.js';

// ─── Customers ──────────────────────────────────────────────────────────────

export class CustomersResource {
  constructor(private http: HttpClient) {}
  /** Rows carry `avatarUrl`, `displayName` and `bestRating` alongside the totals. */
  list(params: PaginationParams & { search?: string } = {}) {
    return this.http.request<{ data: CustomerListRow[] } & JsonObject>({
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
  bulkDelete(handles: string[], opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/customers/bulk-delete',
      body: { handles },
      idempotencyKey: opts.idempotencyKey,
    });
  }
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
