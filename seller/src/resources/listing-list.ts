/**
 * `GET /v1/listings` query (ListingsResource.list): filters, sorting and the age / engagement knobs the dashboard's
 * /listings page has.
 */
import type { PaginationParams, Platform } from './_shared.js';

/** Every `sortBy` of `GET /v1/listings`. */
export const LISTINGS_SORT_FIELDS = [
  'created_at',
  'updated_at',
  'price',
  'health',
  'days_listed',
  'last_price_change',
  'likes',
  'watchers',
  'views',
] as const;
export type ListingsSortField = (typeof LISTINGS_SORT_FIELDS)[number];

export type ListingsListParams = PaginationParams & {
  platform?: Platform | `web3_${string}`;
  status?: string;
  search?: string;
  kind?: 'physical' | 'web3';
  stillLive?: boolean;
  sku?: string;
  updatedSince?: string;
  /** Work assignment: me | none | any | member id (see workAssignment). */
  assignee?: string;
  /**
   * Order (default created_at, desc). `health` = quality score (asc = worst first), `days_listed` (desc = stalest
   * first), `last_price_change` (asc = longest unchanged first), `likes` / `watchers` / `views` = current marketplace
   * engagement summed across channels. Ignored with `updatedSince`.
   */
  sortBy?: ListingsSortField;
  sortOrder?: 'asc' | 'desc';
  /** Listed at least / at most this many days. */
  listedDaysMin?: number;
  listedDaysMax?: number;
  /** The price has not changed for at least this many days. */
  noPriceChangeDays?: number;
  /** At least this many likes + watchers across the listing's marketplaces. */
  engagementMin?: number;
};

/** The age fields on every `GET /v1/listings` row. */
export interface ListingRowAge {
  /** Whole days since the listing first went live; null when never listed. */
  daysListed: number | null;
  /** Live and listed at least the store's `staleAfterDays` (listing defaults, default 60). */
  stale: boolean;
}
