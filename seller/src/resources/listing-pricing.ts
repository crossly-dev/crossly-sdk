/**
 * The money column on a `GET /v1/listings` row (`pricing`), the same numbers
 * the dashboard's /listings page shows on the right of each row.
 */

/** One averaged price. `amount` is a decimal string in major units ("24.50"). */
export interface ListingRowPrice {
  amount: string;
  /** ISO 4217. Never an average across currencies: the listing's own currency wins. */
  currency: string;
  /** Samples behind it: active marketplace rows (asking) or units sold (sale). */
  count: number;
}

export interface ListingRowPricing {
  /** Average price across the listing's ACTIVE marketplace rows (overrides and price rules applied); null when it is live nowhere. */
  avgAsking: ListingRowPrice | null;
  /** Average price per unit over its completed sales, refunds netted; null when it never sold. */
  avgSale: ListingRowPrice | null;
}
