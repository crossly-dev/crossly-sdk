import type { HttpClient, IdempotencyOpts, JsonObject } from './_shared.js';

// The scheduled queue (feature scheduled-queue-calendar): every publish, delist and relist booked for later, booking
// one or a drip of many, and taking one off. Routes: GET /v1/listings/scheduled, POST /v1/listings/schedule,
// POST /v1/listings/:id/unschedule.

export type ListingScheduleVerb = 'publish' | 'delist' | 'relist';

export interface ScheduledListingEntry {
  key: string;
  listingId: string;
  title: string | null;
  imageUrl: string | null;
  listingStatus: string;
  verb: ListingScheduleVerb;
  /** null = every marketplace the listing is live on when it fires. */
  platforms: string[] | null;
  runAt: string;
  /** The delist / relist booking; null for a publish. */
  actionId: string | null;
}

export interface ScheduledListOptions {
  /** ISO 8601; default now. */
  from?: string;
  /** ISO 8601; default 31 days after from (at most 62). */
  to?: string;
  verb?: ListingScheduleVerb;
}

export interface ScheduleListingsBody {
  ids: string[];
  /** Default publish. */
  verb?: ListingScheduleVerb;
  mode: 'at' | 'drip';
  /** mode at: ISO 8601 with an offset. */
  at?: string;
  /** mode drip: listings a day (default times.length). */
  perDay?: number;
  /** mode drip: ISO 8601 with an offset. */
  startAt?: string;
  /** mode drip: "HH:MM" times of the day in tz. */
  times?: string[];
  tz?: string;
  platforms?: string[];
  confirmOverFreeQuota?: boolean;
}

export class ListingScheduleResource {
  constructor(private http: HttpClient) {}

  /** Bookings due in a window, soonest first. Envelope: `{ data: ScheduledListingEntry[], meta: { from, to } }`. */
  list(opts: ScheduledListOptions = {}) {
    const query: Record<string, string> = {};
    for (const [k, v] of Object.entries(opts)) if (v !== undefined && v !== null) query[k] = String(v);
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/listings/scheduled',
      query: Object.keys(query).length > 0 ? query : undefined,
    });
  }

  /**
   * Book (or move) listings: at one time, or on a drip. Booking a listing again moves it, so a reschedule is the
   * same call. Envelope: `{ data: { verb, scheduled, skipped, firstAt, lastAt, days, message } }`.
   */
  schedule(body: ScheduleListingsBody, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/listings/schedule',
      body: body as unknown as JsonObject,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Take a listing off the queue (all its bookings, or one `verb` / `actionId`). */
  unschedule(listingId: string, body: { verb?: ListingScheduleVerb; actionId?: string } = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/listings/${encodeURIComponent(listingId)}/unschedule`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
