import type { HttpClient, IdempotencyOpts } from './_shared.js';
import type { GetEventAnalyticResponse, GetEventAnalyticResponseData } from '../generated/api-types.js';

// ─── Seller events: your own events with RSVPs ─────────────────────────────

export type SellerEventKind = 'launch' | 'sale' | 'live_show' | 'drop' | 'meetup' | 'pop_up' | 'workshop' | 'party' | 'other';
export type SellerEventStatus = 'draft' | 'published' | 'cancelled';
export type SellerEventPhase = 'upcoming' | 'live' | 'ended';
export interface SellerEventDropRef { type: 'brand' | 'line'; id: string }

export interface SellerEvent {
  id: string;
  /** The public page is `/shop/events/<slug>`. */
  slug: string;
  kind: SellerEventKind;
  title: string;
  description: string | null;
  coverImageUrl: string | null;
  startsAt: string;
  endsAt: string | null;
  locationType: 'online' | 'in_person' | 'world';
  locationText: string | null;
  locationUrl: string | null;
  status: SellerEventStatus;
  phase: SellerEventPhase;
  rsvpEnabled: boolean;
  capacity: number | null;
  /** platform_listing ids of your Crossly listings. */
  listingIds: string[];
  liveStreamId: string | null;
  dropRef: SellerEventDropRef | null;
  discountCodeId: string | null;
  featureOnStorefront: boolean;
  notifyFollowers: boolean;
  notifiedAt: string | null;
  viewCount: number;
  goingCount: number;
  interestedCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface SellerEventInput {
  kind: SellerEventKind;
  title: string;
  /** ISO 8601 with offset. */
  startsAt: string;
  endsAt?: string | null;
  description?: string | null;
  coverImageUrl?: string | null;
  locationType?: 'online' | 'in_person' | 'world';
  locationText?: string | null;
  locationUrl?: string | null;
  rsvpEnabled?: boolean;
  capacity?: number | null;
  listingIds?: string[];
  liveStreamId?: string | null;
  dropRef?: SellerEventDropRef | null;
  discountCodeId?: string | null;
  featureOnStorefront?: boolean;
  notifyFollowers?: boolean;
}

export interface SellerEventAttendee { userId: string; name: string; username: string | null; avatarUrl: string | null; status: 'going' | 'interested'; createdAt: string }
export type SellerEventAnalytics = GetEventAnalyticResponseData;

export class SellerEventsResource {
  constructor(private http: HttpClient) {}

  /** Your events, newest start first. */
  list() {
    return this.http.request<{ data: SellerEvent[] }>({ method: 'GET', path: '/v1/events' });
  }

  /** Create an event — a draft unless `publish: true`. */
  create(body: SellerEventInput & { publish?: boolean }, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: SellerEvent }>({ method: 'POST', path: '/v1/events', body, idempotencyKey: opts.idempotencyKey });
  }

  get(id: string) {
    return this.http.request<{ data: SellerEvent }>({ method: 'GET', path: `/v1/events/${encodeURIComponent(id)}` });
  }

  /** Omitted fields are unchanged; null clears. */
  update(id: string, body: Partial<SellerEventInput>, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: SellerEvent }>({ method: 'PATCH', path: `/v1/events/${encodeURIComponent(id)}`, body, idempotencyKey: opts.idempotencyKey });
  }

  /** Delete a draft, or cancel a published event. */
  cancel(id: string) {
    return this.http.request<{ data: { deleted: boolean; event: SellerEvent | null } }>({ method: 'DELETE', path: `/v1/events/${encodeURIComponent(id)}` });
  }

  /** Publish: the page goes live; with notifyFollowers your followers are told once. */
  publish(id: string) {
    return this.http.request<{ data: SellerEvent }>({ method: 'POST', path: `/v1/events/${encodeURIComponent(id)}/publish` });
  }

  attendees(id: string) {
    return this.http.request<{ data: SellerEventAttendee[] }>({ method: 'GET', path: `/v1/events/${encodeURIComponent(id)}/attendees` });
  }

  analytics(id: string) {
    return this.http.request<GetEventAnalyticResponse>({ method: 'GET', path: `/v1/events/${encodeURIComponent(id)}/analytics` });
  }
}
