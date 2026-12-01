import type { HttpClient, StoreOpts } from './_shared.js';

// ─── Appointments ───────────────────────────────────────────────────────────────────────────────────────────────
//
// Buyer ↔ seller appointments (viewings, consignment intake, authentication checks, wholesale calls), booked on the
// store's Calendoro account. Types need `listings:*`, bookings `orders:*`; a buyer's own need `buyer:orders:*`.
// `meta.enabled` is false when appointments are not switched on for Crossly. In the app: Hub → Appointments.

export type AppointmentPurpose = 'viewing' | 'consignment_intake' | 'authentication' | 'wholesale_call' | 'other';
export type AppointmentLocationKind = 'in_person' | 'phone' | 'video';
export type AppointmentStatus = 'confirmed' | 'pending' | 'cancelled' | 'no_show' | 'completed';

export interface AppointmentLocation {
  kind: AppointmentLocationKind;
  /** The address (in person) or the number to call (phone); null for video. */
  value: string | null;
}

export interface AppointmentType {
  id: string;
  slug: string;
  title: string;
  description: string;
  purpose: AppointmentPurpose;
  durationMinutes: number;
  location: AppointmentLocation | null;
  bufferBeforeMinutes: number;
  bufferAfterMinutes: number;
  minimumNoticeMinutes: number;
  maxHorizonDays: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AppointmentTypeInput {
  title: string;
  description?: string;
  purpose?: AppointmentPurpose;
  durationMinutes: number;
  location: { kind: AppointmentLocationKind; value?: string | null };
  bufferBeforeMinutes?: number;
  bufferAfterMinutes?: number;
  /** Default 240 (4 hours). */
  minimumNoticeMinutes?: number;
  /** Default 60. */
  maxHorizonDays?: number;
  /** False = disabled (hidden from buyers). Default true. */
  active?: boolean;
}

export interface AppointmentTimeRange {
  /** HH:MM. */
  start: string;
  /** HH:MM, or 24:00. */
  end: string;
}

export interface AppointmentAvailability {
  timeZone: string;
  /** Ranges per ISO weekday, '1' = Monday … '7' = Sunday; a missing day is closed. */
  weekly: Partial<Record<'1' | '2' | '3' | '4' | '5' | '6' | '7', AppointmentTimeRange[]>>;
  overrides: Array<{ date: string; ranges: AppointmentTimeRange[] }>;
}

export interface AppointmentBooking {
  id: string;
  typeId: string;
  typeTitle: string;
  startsAt: string;
  endsAt: string;
  timeZone: string;
  status: AppointmentStatus;
  invitee: { name: string; email: string | null };
  buyerUserId: string | null;
  location: (AppointmentLocation & { joinUrl: string | null }) | null;
  cancelReason: string | null;
}

export interface MyAppointment {
  id: string;
  bookingId: string;
  storefrontId: string;
  storeName: string | null;
  storeSlug: string | null;
  title: string;
  startsAt: string;
  endsAt: string;
  timeZone: string | null;
  status: AppointmentStatus;
  location: (AppointmentLocation & { joinUrl: string | null }) | null;
  manageUrl: string | null;
}

export interface AppointmentBookInput {
  typeId: string;
  /** One of the times `slots` returned. */
  startAt: string;
  timeZone: string;
  name: string;
  email: string;
  note?: string;
}

export class AppointmentsResource {
  constructor(private http: HttpClient) {}

  /** Your appointment types, disabled ones too. Requires `listings:read`. */
  types(opts: StoreOpts = {}) {
    return this.http.request<{ data: AppointmentType[]; meta?: { enabled: boolean } }>({ method: 'GET', path: '/v1/appointments/types', storefrontId: opts.storefrontId });
  }

  /** Create an appointment type. Requires `listings:write`. */
  createType(input: AppointmentTypeInput, opts: StoreOpts = {}) {
    return this.http.request<{ data: AppointmentType }>({ method: 'POST', path: '/v1/appointments/types', body: input, storefrontId: opts.storefrontId });
  }

  /** Change an appointment type; `active: false` disables it. Requires `listings:write`. */
  updateType(id: string, patch: Partial<AppointmentTypeInput>, opts: StoreOpts = {}) {
    return this.http.request<{ data: AppointmentType }>({ method: 'PATCH', path: `/v1/appointments/types/${encodeURIComponent(id)}`, body: patch, storefrontId: opts.storefrontId });
  }

  /** Open times of a type between two dates (YYYY-MM-DD) in a time zone. Requires `listings:read`. */
  slots(id: string, q: { start: string; end: string; timeZone: string }, opts: StoreOpts = {}) {
    return this.http.request<{ data: { timeZone: string; slots: string[] } }>({ method: 'GET', path: `/v1/appointments/types/${encodeURIComponent(id)}/slots`, query: q, storefrontId: opts.storefrontId });
  }

  /** Your weekly appointment hours. Requires `listings:read`. */
  availability(opts: StoreOpts = {}) {
    return this.http.request<{ data: AppointmentAvailability | null; meta: { enabled: boolean } }>({ method: 'GET', path: '/v1/appointments/availability', storefrontId: opts.storefrontId });
  }

  /** Replace your weekly appointment hours. Requires `listings:write`. */
  setAvailability(availability: AppointmentAvailability, opts: StoreOpts = {}) {
    return this.http.request<{ data: AppointmentAvailability }>({ method: 'PUT', path: '/v1/appointments/availability', body: availability, storefrontId: opts.storefrontId });
  }

  /** Booked appointments, upcoming (default) or past, paged by `cursor`. Requires `orders:read`. */
  bookings(q: { when?: 'upcoming' | 'past'; cursor?: string; limit?: number } & StoreOpts = {}) {
    const query: Record<string, string> = {};
    if (q.when) query.when = q.when;
    if (q.cursor) query.cursor = q.cursor;
    if (q.limit) query.limit = String(q.limit);
    return this.http.request<{ data: AppointmentBooking[]; meta: { enabled: boolean; nextCursor: string | null } }>({
      method: 'GET',
      path: '/v1/appointments/bookings',
      query: Object.keys(query).length ? query : undefined,
      storefrontId: q.storefrontId,
    });
  }

  /** Book an open time for someone. 409 when the time was just taken. Requires `orders:write`. */
  book(input: AppointmentBookInput, opts: StoreOpts = {}) {
    return this.http.request<{ data: AppointmentBooking }>({ method: 'POST', path: '/v1/appointments/bookings', body: input, storefrontId: opts.storefrontId });
  }

  /** Cancel a booked appointment. Requires `orders:write`. */
  cancel(id: string, reason?: string, opts: StoreOpts = {}) {
    return this.http.request<{ data: AppointmentBooking }>({ method: 'POST', path: `/v1/appointments/bookings/${encodeURIComponent(id)}/cancel`, body: reason ? { reason } : {}, storefrontId: opts.storefrontId });
  }

  /** Move a booked appointment to another open time. Requires `orders:write`. */
  reschedule(id: string, startAt: string, reason?: string, opts: StoreOpts = {}) {
    return this.http.request<{ data: AppointmentBooking }>({ method: 'POST', path: `/v1/appointments/bookings/${encodeURIComponent(id)}/reschedule`, body: { startAt, ...(reason ? { reason } : {}) }, storefrontId: opts.storefrontId });
  }

  /** Mark that the buyer did not come. Requires `orders:write`. */
  noShow(id: string, opts: StoreOpts = {}) {
    return this.http.request<{ data: AppointmentBooking }>({ method: 'POST', path: `/v1/appointments/bookings/${encodeURIComponent(id)}/no-show`, storefrontId: opts.storefrontId });
  }

  /** The signed-in buyer's own appointments. Requires `buyer:orders:read`. */
  mine() {
    return this.http.request<{ data: { upcoming: MyAppointment[]; past: MyAppointment[] } }>({ method: 'GET', path: '/v1/buyer/appointments' });
  }

  /** The buyer cancels one of their upcoming appointments. Requires `buyer:orders:write`. */
  cancelMine(id: string, reason?: string) {
    return this.http.request<{ data: { ok: true } }>({ method: 'POST', path: `/v1/buyer/appointments/${encodeURIComponent(id)}/cancel`, body: reason ? { reason } : {} });
  }
}
