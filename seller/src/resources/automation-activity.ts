import type { HttpClient, JsonObject } from './_shared.js';

// ─── Sharing & bots activity ────────────────────────────────────────────────
//
// What the seller's engagement automations did (closet / community / party shares, relists, bumps, offers to likers,
// follows and unfollows), what runs next, today's cap usage and what it earned. In the app: Automation › Activity.

export type ActivityRange = '24h' | '7d' | '30d';
export type ActivityView = 'shares' | 'relists' | 'offers' | 'follows';
export type ActivityAction =
  | 'self_share'
  | 'community_share'
  | 'party_share'
  | 'relist'
  | 'bump'
  | 'offer_sent'
  | 'follow'
  | 'unfollow';
export type ActivityStatus = 'done' | 'failed' | 'skipped';

export interface ActivityEventsOptions {
  range?: ActivityRange;
  view?: ActivityView;
  action?: ActivityAction;
  /** A marketplace id, e.g. `poshmark`. */
  platform?: string;
  status?: ActivityStatus;
  workflowId?: string;
  page?: number;
  /** 1–100, default 25. */
  limit?: number;
}

function queryOf(opts: object): Record<string, string> | undefined {
  const query: Record<string, string> = {};
  for (const [k, v] of Object.entries(opts)) if (v !== undefined && v !== null) query[k] = String(v);
  return Object.keys(query).length > 0 ? query : undefined;
}

export class AutomationActivityResource {
  constructor(private http: HttpClient) {}

  /** Per marketplace counts for the range, the next scheduled fires and today's cap usage. Envelope: `{ data: { summary, next, caps } }`. */
  overview(opts: { range?: ActivityRange } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/automation/activity', query: queryOf(opts) });
  }

  /** The tracker: one row per action, newest first. Envelope: `{ data: ActivityEvent[], pagination, meta: { partial } }`. */
  events(opts: ActivityEventsOptions = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/automation/activity/events', query: queryOf(opts) });
  }

  /** Likes, offers and sales in the 72h after a share / relist / bump, against listings with none. Envelope: `{ data }`. */
  outcomes(opts: { range?: ActivityRange } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/automation/activity/outcomes', query: queryOf(opts) });
  }
}
