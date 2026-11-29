import type { HttpClient } from './_shared.js';
import type {
  GetWorldManageLedgerResponse,
  GetWorldManageOverviewResponse,
  GetWorldManageVisitorResponse,
  ListSpatialLeasesResponse,
} from '../generated/api-types.js';

// ─── Managing your Crossly World presence ─────────────────────────────────
//
// The reads behind the seller's Crossly World hub: everything at a glance, who
// came to your world shop, and the world money ledger (plots, maintenance,
// rent, deed sales, staff wages, shifts, stalls). Plus the lease board on
// every street. Actions live on the resources that own them (spatial for
// property and staff, worldConventions, stalls, worldAccount for shifts).

/** A world management read, as the api returns it. */
export type WorldManageRecord = Record<string, unknown>;

/** 7, 30 or 90 days; anything else reads as 30. */
export interface WorldManageWindow { days?: 7 | 30 | 90 }

export class WorldManageResource {
  constructor(private readonly http: HttpClient) {}

  /** Your shop and addresses, property, staff and shifts, conventions, stalls, 30-day visitors and money. */
  overview() {
    return this.http.request<GetWorldManageOverviewResponse>({ method: 'GET', path: '/v1/world/manage/overview' });
  }

  /** Your world shop's funnel, attention by day, and the most-looked and most-wanted items. */
  visitors(params: WorldManageWindow = {}) {
    return this.http.request<GetWorldManageVisitorResponse>({ method: 'GET', path: '/v1/world/manage/visitors', query: params });
  }

  /** World money in and out over the window, with totals by kind and the latest lines. */
  ledger(params: WorldManageWindow = {}) {
    return this.http.request<GetWorldManageLedgerResponse>({ method: 'GET', path: '/v1/world/manage/ledger', query: params });
  }

  /** Plots offered for lease on every street, cheapest first. */
  leaseOffers() {
    return this.http.request<ListSpatialLeasesResponse>({ method: 'GET', path: '/v1/spatial/leases' });
  }
}
