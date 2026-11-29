// ── Cart: add, read, remove ──
//
// Composed onto `BuyerResource` as `buyer.cart`. Saved-for-later lives on
// `buyer.savedForLater`; buying one listing without a cart is `buyer.buy()`.

import type { HttpClient } from '../_shared.js';

export interface CartLine {
  id: string;
  platformListingId: string;
  quantity: number;
  /** The price captured when the line was added, in cents. Not a quote: checkout re-prices. */
  unitPriceCents: number;
  slug?: string | null;
  title?: string | null;
  listingStatus?: string | null;
  /** The option this line is (`ListingDetail.variants[].id`) on a listing with options; null otherwise. */
  listingVariantId?: string | null;
}

export interface AddToCartInput {
  listingSlug: string;
  /** 1–10. Adding a listing (and option) already in the cart adds to that line. */
  quantity?: number;
  /**
   * The option to add, on a listing with options (`ListingDetail.variants[].id`). Required there: without it
   * (or with one no longer offered) the add is refused with 400 and `details.options` listing them.
   */
  listingVariantId?: string;
  /** Where in Crossly World it was added, e.g. `room:<publicSlug>`. */
  via?: string;
}

/** The buyer's Crossly cart. Requires `buyer:cart:read` / `buyer:cart:write`. */
export class BuyerCartResource {
  constructor(private http: HttpClient) {}

  /** The lines, at the price each was added (checkout re-prices). */
  get() {
    return this.http.request<{ data: CartLine[] }>({ method: 'GET', path: '/v1/buyer/cart' });
  }

  /** Add a listing (one option of it, on a listing with options). Returns the line. */
  add(input: AddToCartInput) {
    return this.http.request<{ data: { id: string; quantity: number; unitPriceCents: number } }>({
      method: 'POST',
      path: '/v1/buyer/cart/items',
      body: input,
    });
  }

  /** Remove a line. */
  remove(cartItemId: string) {
    return this.http.request<void>({
      method: 'DELETE',
      path: `/v1/buyer/cart/items/${encodeURIComponent(cartItemId)}`,
    });
  }
}
