import type { HttpClient, IdempotencyOpts, StoreOpts } from './_shared.js';
import type { GetWorldRailResponse, ListWorldVenuesItem, ListWorldVenuesResponse } from '../generated/api-types.js';

// ─── Crossly Worlds: stall counters, venues and full conventions (spec WD4) ──
//
// Stalls: the aerial booking read, and the counter picker (ANY of your live
// listings; the counter shows the ones you pick, up to its capacity).
// Conventions: rent a Convention Center hall, sell booth tiers, take
// applications or open booking, assign booths, take booth fees on the Worlds
// rails, check exhibitors in, edit the hall design, read the status page.
// Money calls (create, cancel a rental, pay a booth fee) need a full-access
// token and an idempotencyKey (reuse it on retries).

export type WorldRail = 'cash' | 'cbx';
export type WorldRecord = ListWorldVenuesItem;

export interface CounterSearchParams {
  q?: string;
  category?: string;
  min?: number;
  max?: number;
  street?: string;
  limit?: number;
  offset?: number;
}
export interface CounterHit {
  listingId: string;
  slug: string;
  title: string;
  priceCents: number;
  imageUrl: string | null;
  category: string | null;
  allowed: boolean;
}
export interface BoothTierInput {
  name: string;
  size: 'small' | 'medium' | 'large';
  priceCents: number;
  count: number;
  perks?: string[];
}
export interface CreateConventionFullBody {
  title: string;
  description?: string | null;
  theme?: string;
  categorySlug?: string | null;
  venueId: string;
  startsOn: string;
  endsOn: string;
  opensHour?: number;
  closesHour?: number;
  timezone?: string;
  rail: WorldRail;
  tiers: BoothTierInput[];
  bookingMode?: 'application' | 'open';
  revenueShareBps?: number;
  sellerLimits?: { maxSellers?: number | null; perSellerBooths?: number; categories?: string[] };
  promotion?: { adsCampaignId?: string | null; brandingEvent?: boolean; featuredRequested?: boolean };
}

function query(o: Record<string, string | number | undefined>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(o)) if (v !== undefined) out[k] = String(v);
  return out;
}
const enc = (s: string) => encodeURIComponent(s);

export class WorldBoothsResource {
  constructor(private readonly http: HttpClient) {}

  /** A street from above for booking: spots, owners, booth sizes, events, who is booked per date. */
  streetAerial(slug: string, params: { from?: string; days?: number } = {}) {
    return this.http.request<WorldRecord>({ method: 'GET', path: `/v1/stalls/streets/${enc(slug)}/aerial`, query: query(params) });
  }

  /** Search any of your live listings for a counter or booth. */
  searchListings(params: CounterSearchParams = {}, opts: StoreOpts = {}) {
    return this.http.request<{ data: CounterHit[]; meta?: { hasMore?: boolean } }>({
      storefrontId: opts.storefrontId,
      method: 'GET',
      path: '/v1/stalls/listing-search',
      query: query({ ...params }),
    });
  }

  /** A stall counter's picked listings, booth kind and capacity. */
  stallCounter(bookingId: string, opts: StoreOpts = {}) {
    return this.http.request<WorldRecord>({
      storefrontId: opts.storefrontId,
      method: 'GET',
      path: `/v1/stalls/bookings/${enc(bookingId)}/counter`,
    });
  }

  /** Which Worlds rails are on now. */
  rails() {
    return this.http.request<GetWorldRailResponse>({ method: 'GET', path: '/v1/world/rails' });
  }

  /** The Convention Center halls and the days taken. */
  venues(params: { from?: string; to?: string } = {}) {
    return this.http.request<ListWorldVenuesResponse>({ method: 'GET', path: '/v1/world/venues', query: query(params) });
  }

  /** What a hall costs for those days. */
  quoteVenue(venueId: string, startsOn: string, endsOn: string) {
    return this.http.request<WorldRecord>({ method: 'GET', path: `/v1/world/venues/${enc(venueId)}/quote`, query: { startsOn, endsOn } });
  }

  /** Create a convention in full (rents and pays for the venue). */
  createConvention(body: CreateConventionFullBody, opts: IdempotencyOpts & StoreOpts = {}) {
    return this.http.request<WorldRecord>({
      storefrontId: opts.storefrontId,
      method: 'POST',
      path: '/v1/world/conventions/full',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Cancel a hall rental (whole rent back until 7 days before). */
  cancelVenue(venueBookingId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<WorldRecord>({
      method: 'POST',
      path: `/v1/world/venue-bookings/${enc(venueBookingId)}/cancel`,
      body: {},
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** A convention you organise: settings, tiers, sellers, venue. */
  manage(conventionId: string) {
    return this.http.request<WorldRecord>({ method: 'GET', path: `/v1/world/conventions/${enc(conventionId)}/manage` });
  }

  /** The organiser's status page. */
  status(conventionId: string) {
    return this.http.request<WorldRecord>({ method: 'GET', path: `/v1/world/conventions/${enc(conventionId)}/status-page` });
  }

  /** Approve or decline an application. */
  decide(conventionId: string, exhibitorId: string, decision: 'approve' | 'decline') {
    return this.http.request<WorldRecord>({
      method: 'POST',
      path: `/v1/world/conventions/${enc(conventionId)}/sellers/decide`,
      body: { exhibitorId, decision },
    });
  }

  /** Move a seller to another booth of their tier. */
  assignBooth(conventionId: string, exhibitorId: string, boothKey: string) {
    return this.http.request<WorldRecord>({
      method: 'POST',
      path: `/v1/world/conventions/${enc(conventionId)}/sellers/assign`,
      body: { exhibitorId, boothKey },
    });
  }

  /** Check an exhibitor in (organiser), or yourself (no exhibitorId). */
  checkIn(conventionId: string, exhibitorId?: string) {
    return this.http.request<WorldRecord>({
      method: 'POST',
      path: `/v1/world/conventions/${enc(conventionId)}/check-in`,
      body: exhibitorId ? { exhibitorId } : {},
    });
  }

  /** The hall design. */
  hall(conventionId: string) {
    return this.http.request<WorldRecord>({ method: 'GET', path: `/v1/world/conventions/${enc(conventionId)}/hall` });
  }

  /** Save the hall design. */
  saveHall(conventionId: string, doc: unknown, expectedVersion: number) {
    return this.http.request<WorldRecord>({
      method: 'PUT',
      path: `/v1/world/conventions/${enc(conventionId)}/hall`,
      body: { doc, expectedVersion },
    });
  }

  /** Apply for (or, in open mode, book) a booth tier. */
  applyForBooth(conventionId: string, body: { tierId: string; note?: string | null; categories?: string[] }) {
    return this.http.request<WorldRecord>({ method: 'POST', path: `/v1/world/conventions/${enc(conventionId)}/booths/apply`, body });
  }

  /** Pay your booth fee to the organiser. */
  payBoothFee(conventionId: string, rail: WorldRail, opts: IdempotencyOpts = {}) {
    return this.http.request<WorldRecord>({
      method: 'POST',
      path: `/v1/world/conventions/${enc(conventionId)}/booth-fee`,
      body: { rail },
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Pick what your booth shows. */
  setMyBooth(conventionId: string, listingIds: string[]) {
    return this.http.request<WorldRecord>({ method: 'PUT', path: `/v1/world/conventions/${enc(conventionId)}/my-booth`, body: { listingIds } });
  }

  /** A convention from the exhibitor side: tiers left, the rails that pay now, and your own booth. */
  exhibit(conventionId: string) {
    return this.http.request<WorldRecord>({ method: 'GET', path: `/v1/world/conventions/${enc(conventionId)}/exhibit` });
  }

  /** Convention messages you may read (organiser: `withUserId` narrows to one seller). */
  messages(conventionId: string, withUserId?: string) {
    return this.http.request<{ data: WorldRecord[] }>({
      method: 'GET',
      path: `/v1/world/conventions/${enc(conventionId)}/messages${withUserId ? `?with=${enc(withUserId)}` : ''}`,
    });
  }

  /** Send a convention message: the organiser to one seller (or all), an exhibitor to the organiser. */
  sendMessage(conventionId: string, body: { body: string; toUserId?: string | null }) {
    return this.http.request<WorldRecord>({ method: 'POST', path: `/v1/world/conventions/${enc(conventionId)}/messages`, body });
  }
}
