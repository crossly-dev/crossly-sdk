/**
 * TaxResource (crossly.tax): mileage trips, saved mileage places, sourcing-trip suggestions, Schedule C and sales-tax
 * registrations over /v1/mileage* and /v1/tax/*. Split out of discovery.ts (650-line cap), which re-exports it.
 */
import type { HttpClient, IdempotencyOpts, JsonObject } from './_shared.js';

export class TaxResource {
  constructor(private http: HttpClient) {}
  /**
   * Logged trips, newest first, paged (`limit` default 100, clamped to 500; `pagination.total` is the full count).
   * `from` / `to` (YYYY-MM-DD, inclusive, from <= to) narrow it to a period and combine with `year`.
   */
  mileage(params: { year?: number; from?: string; to?: string; page?: number; limit?: number } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/mileage', query: params });
  }
  mileageSummary(params: { year?: number } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/mileage/summary', query: params });
  }

  /**
   * Log a business mileage trip.
   *
   * `date` is ISO YYYY-MM-DD and `miles` is the trip distance — the deduction
   * is computed from the year's IRS rate at read time, so nothing here needs a
   * dollar amount. With `roundTrip`, `miles` is one way and the stored total is
   * both legs. `fromPlaceId` / `toPlaceId` name saved places (`mileagePlaces()`);
   * `miles` may then be left out when the pair was driven before.
   * `repeatWeeklyUntil` logs the same trip every week up to that date (not past
   * today); `sourcingLogRef` ties it to a sourcing receipt (one trip each, else 409).
   */
  createMileage(
    body: {
      date: string;
      miles?: number;
      purpose: string;
      startLocation?: string | null;
      endLocation?: string | null;
      notes?: string | null;
      roundTrip?: boolean;
      fromPlaceId?: string | null;
      toPlaceId?: string | null;
      sourcingLogRef?: string | null;
      repeatWeeklyUntil?: string | null;
    },
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/mileage',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /**
   * Amend a logged trip. Every field is optional; omitted ones are untouched. Toggling `roundTrip` without `miles`
   * keeps the one-way leg and recomputes the total.
   */
  updateMileage(
    id: string,
    body: Partial<{
      date: string;
      miles: number;
      purpose: string;
      startLocation: string | null;
      endLocation: string | null;
      notes: string | null;
      roundTrip: boolean;
      fromPlaceId: string | null;
      toPlaceId: string | null;
      sourcingLogRef: string | null;
    }>,
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<JsonObject>({
      method: 'PATCH',
      path: `/v1/mileage/${encodeURIComponent(id)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Delete a logged trip. Irreversible — it is a tax record, not a draft. */
  deleteMileage(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/mileage/${encodeURIComponent(id)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Saved mileage places (home first, then by name): the From / To of a trip. */
  mileagePlaces() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/mileage/places' });
  }
  mileagePlace(id: string) {
    return this.http.request<JsonObject>({ method: 'GET', path: `/v1/mileage/places/${encodeURIComponent(id)}` });
  }
  /** The one-way miles of the newest trip logged between two places (either way); `legMiles` null when never driven. */
  mileageRoute(params: { fromPlaceId: string; toPlaceId: string }) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/mileage/places/route', query: params });
  }
  /** Save a place. `isHome` makes it the one home (the From of suggested sourcing trips). */
  createMileagePlace(
    body: { name: string; address?: string | null; lat?: number | null; lng?: number | null; isHome?: boolean },
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/mileage/places',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  updateMileagePlace(
    id: string,
    body: Partial<{ name: string; address: string | null; lat: number | null; lng: number | null; isHome: boolean }>,
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<JsonObject>({
      method: 'PATCH',
      path: `/v1/mileage/places/${encodeURIComponent(id)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Delete a place; its trips keep their start / end text. */
  deleteMileagePlace(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/mileage/places/${encodeURIComponent(id)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * Suggested round trips for sourcing-log receipts that name a vendor, each with a ready `createMileage` draft and
   * the trip already logged for it (`tripId`). Writes nothing. Omit `sourcingLogRefs` for the newest 50 receipts.
   */
  mileageFromSourcing(body: { sourcingLogRefs?: string[] } = {}) {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/mileage/from-sourcing', body });
  }
  /**
   * Schedule C for a tax year, from the same P&L as `books.get()`: line 1 gross receipts before refunds, line 2
   * refunds, COGS in Part III, completed sales only. `books.get({ year, period })` has it by quarter or month.
   */
  scheduleC(params: { year: number }) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/tax/schedule-c', query: params });
  }
  /**
   * Where Crossly collects sales tax as the marketplace facilitator today (its active Stripe Tax registrations):
   * `{ data: [{ country, state, type, activeFrom, expiresAt }], meta: { jurisdictions, refreshedAt } }`.
   */
  crosslyCollects() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/tax/crossly-collects' });
  }
  /**
   * Sales tax on your Crossly marketplace sales in a window (default: this calendar year): the sales Crossly did
   * NOT collect on, by jurisdiction (`mayOwe` marks the ones you may owe yourself), what Crossly collected, and
   * where it collects today. Disclosure only; check your state's rules.
   */
  salesTax(params: { from?: string; to?: string } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/tax/sales-tax', query: params });
  }
  /** The individual Crossly sales Crossly did not collect sales tax on, newest first. */
  salesTaxNotCollected(params: { from?: string; to?: string; page?: number; limit?: number } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/tax/sales-tax/not-collected', query: params });
  }
  /** One Crossly order's sales-tax status: who collected it, where, and the seller notice. */
  orderSalesTax(orderId: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/orders/${encodeURIComponent(orderId)}/sales-tax`,
    });
  }
}
