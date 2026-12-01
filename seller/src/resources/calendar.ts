import type { HttpClient, StoreOpts } from './_shared.js';

// ─── Store calendar ─────────────────────────────────────────────────────────────────────────────────────────────
//
// Everything on the store's clock in one read: scheduled listings, drops, live shows, timed sales, events, rentals,
// scheduled workflow runs, vacation, estimated tax deadlines and goal period ends, each with the dashboard page that
// manages it and the clashes it has (a drop during a live show, a sale while on vacation). In the app: Calendar.

export type CalendarKind =
  | 'scheduled_publish'
  | 'drop'
  | 'live_show'
  | 'sale'
  | 'event'
  | 'rental'
  | 'workflow_run'
  | 'vacation'
  | 'tax_deadline'
  | 'goal_period_end'
  | 'appointment';

export interface CalendarConflict {
  /** The other entry's id. */
  id: string;
  reason: string;
}

export interface CalendarEntry {
  id: string;
  kind: CalendarKind;
  /** The exact feature (`brand_drop`, `auction`, `party`, `listing`, `workflow`…). */
  source: string;
  sourceId: string;
  title: string;
  startsAt: string;
  /** Exclusive end; null = a moment (or an open-ended vacation). */
  endsAt: string | null;
  allDay: boolean;
  status: string | null;
  /** The dashboard path that manages it. */
  href: string;
  conflict: boolean;
  conflicts: CalendarConflict[];
}

export interface CalendarListOptions extends StoreOpts {
  /** YYYY-MM-DD or ISO 8601. Default: a week ago. */
  from?: string;
  /** YYYY-MM-DD (that whole day) or ISO 8601. Default: 60 days after `from` + 7. At most 186 days after `from`. */
  to?: string;
  /** Only these kinds (default every kind). */
  kinds?: CalendarKind[];
}

export interface CalendarListResponse {
  data: CalendarEntry[];
  meta: { from: string; to: string; kinds: CalendarKind[]; partial: boolean };
}

export class CalendarResource {
  constructor(private http: HttpClient) {}

  /** The store calendar between `from` and `to`, soonest first, with clashes marked. Requires `listings:read`. */
  list(opts: CalendarListOptions = {}) {
    const query: Record<string, string> = {};
    if (opts.from) query.from = opts.from;
    if (opts.to) query.to = opts.to;
    if (opts.kinds?.length) query.kinds = opts.kinds.join(',');
    return this.http.request<CalendarListResponse>({
      method: 'GET',
      path: '/v1/calendar',
      query: Object.keys(query).length ? query : undefined,
      storefrontId: opts.storefrontId,
    });
  }
}
