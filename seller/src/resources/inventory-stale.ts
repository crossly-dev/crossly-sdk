/** GET /v1/inventory/stale: the read of Listings › Stale (the stale inventory playbook). */

/** How long a listing has been live, since its first channel went live: 60, 90 (default) or 180 days. */
export type StaleDays = 60 | 90 | 180;

export interface StaleListingRow {
  id: string;
  title: string | null;
  imageUrl: string | null;
  priceCents: number | null;
  currency: string | null;
  firstLiveAt: string;
  daysListed: number;
  /** Known cost of the linked stock still on the shelf, in cents; null when none is known (never $0). */
  costCents: number | null;
  likes: number;
}

export interface StaleListingsPage {
  days: StaleDays;
  items: StaleListingRow[];
  total: number;
  page: number;
  pageSize: number;
  /** Known cost tied up in the whole stale set (each stock item once), in cents. */
  costTiedUpCents: number;
  costUnknownCount: number;
}

/** A type alias, not an interface, so it passes as the request's query record. */
export type StaleListingsParams = {
  days?: StaleDays;
  page?: number;
  /** 1-100, default 25. */
  pageSize?: number;
};
