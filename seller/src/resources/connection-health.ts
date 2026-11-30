import type { HttpClient, StoreOpts } from './_shared.js';

/** When an account is expected to stop working (a hard token expiry, or the marketplace's typical lifetime). */
export interface ConnectionForecast {
  expiresAt: string | null;
  source: 'token' | 'typical' | null;
  /** Whole days left, rounded up; null when nothing ends the connection on a date. */
  daysLeft: number | null;
  /** Live and expiring within 3 days. */
  expiringSoon: boolean;
  /** The marketplace's typical lifetime in days, when it has one (eBay 548, Etsy 90, Mercari 30). */
  lifetimeDays: number | null;
}

export interface ConnectionHealthAccount {
  /** An OAuth / key connection id (track `oauth`) or a browser-session account id (track `cookie`). */
  id: string;
  track: 'oauth' | 'cookie';
  platform: string;
  slot: number | null;
  handle: string | null;
  authKind: 'oauth' | 'browser_session';
  status: 'active' | 'dead';
  lastVerifiedAt: string | null;
  forecast: ConnectionForecast;
  lifetimeNote: string | null;
  /** Automations that act on this account; `pausedReason: 'connection_expired'` = Crossly paused it for an outage. */
  workflows: Array<{ id: string; name: string; active: boolean; pausedReason: string | null }>;
  /** Detected-event rules written for this account or its marketplace. */
  rules: Array<{ id: string; name: string }>;
  /** Live listings here whose item is also live elsewhere: a sale elsewhere needs this account to delist them. */
  listingsAtRisk: number;
}

export interface ConnectionsHealthResponse {
  data: ConnectionHealthAccount[];
  meta: { expiringSoon: number };
}

/**
 * The connection health center: every marketplace account with its expiry forecast and what depends on it. When an
 * account dies, Crossly pauses the automations that need it and resumes them after you reconnect.
 */
export class ConnectionHealthResource {
  constructor(private http: HttpClient) {}

  /** GET /v1/connections/health — read in the store `storefrontId` names (else the client's / default store). */
  get(opts: StoreOpts = {}) {
    return this.http.request<ConnectionsHealthResponse>({
      method: 'GET',
      path: '/v1/connections/health',
      storefrontId: opts.storefrontId,
    });
  }
}
