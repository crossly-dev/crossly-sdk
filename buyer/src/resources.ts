/**
 * The Buyer API, grouped by what a shopper is doing.
 *
 * In the seller SDK all of this lived on one flat `buyer` resource, because it
 * was one corner of a much larger surface. On its own it reads better split:
 * `cart.quote()` says what it does, `buyer.quoteCart()` was a workaround for
 * not having a namespace.
 *
 * NOTHING HERE SPENDS MONEY. The cart methods fill a basket and price it;
 * `offers.make` proposes a number. There is no method that completes a
 * purchase and no endpoint behind one — paying happens on Crossly, with the
 * person present. Treat that as a guarantee of the API, not an omission.
 */
import type { BuyerHttpClient } from './client.js';
import { BuyerOrdersResource } from './resources/after-purchase.js';
import { BuyerOffersResource } from './resources/commerce.js';
import { BuyerWishlistsResource } from './resources/lists.js';
import type { ActivityNamespace, CashbackFilters, JsonObject, PaginationParams } from './types.js';

export interface IdempotencyOpts {
  idempotencyKey?: string;
}

/** The buyer's own account. */
export class ProfileResource {
  constructor(private http: BuyerHttpClient) {}

  /**
   * Name, email, saved address, and Bucks balance.
   *
   * The saved address is what `cart.quote()` falls back to when pricing
   * delivery, so an empty one is the usual reason a quote comes back with
   * `taxComplete: false`.
   *
   * Requires `buyer:profile:read`.
   */
  get() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/buyer/profile' });
  }
}

/**
 * What this person has bought on Crossly, and what they can do with an order
 * (eligibility, cancel, received, not received, export, report): those come
 * from `BuyerOrdersResource` (./resources/after-purchase.ts).
 */
export class OrdersResource extends BuyerOrdersResource {
  /** Orders, newest first. Requires `buyer:orders:read`. */
  list(params: PaginationParams = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/buyer/orders',
      query: params,
    });
  }
}

/** Scout cashback. */
export class CashbackResource {
  constructor(private http: BuyerHttpClient) {}

  /**
   * Cashback rows — pending, confirmed, paid, expired.
   *
   * `meta.pendingCents` is the number people actually came for, and it counts
   * EVERY row rather than the current page: a page-scoped total answers a
   * question nobody asked and looks wrong on page two.
   *
   * Requires `buyer:cashback:read`, deliberately separate from
   * `buyer:orders:read` — an app that reads what you bought has no automatic
   * business knowing what you earned.
   */
  list(params: CashbackFilters = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/buyer/cashback',
      query: params,
    });
  }
}

/** The shopping basket. */
export class CartResource {
  constructor(private http: BuyerHttpClient) {}

  /** What is currently in the cart. Requires `buyer:cart:read`. */
  get() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/buyer/cart' });
  }

  /**
   * Add a listing to the cart.
   *
   * Keyed by `listingSlug` rather than an internal id: the slug is what a
   * buyer-facing integration already has from a storefront URL, and an id it
   * would have to look up first.
   *
   * On a listing with options, `listingVariantId` (a `catalog.getListing()`
   * `variants[].id`) is required: without it the add is refused with 400 and
   * `details.options` listing them. `via` records where in Crossly World it
   * was added, e.g. `room:<publicSlug>`.
   *
   * Requires `buyer:cart:write`.
   */
  addItem(
    body: { listingSlug: string; quantity?: number; listingVariantId?: string; via?: string },
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/buyer/cart/items',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Remove one line from the cart. Requires `buyer:cart:write`. */
  removeItem(id: string) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/buyer/cart/items/${encodeURIComponent(id)}`,
    });
  }

  /**
   * Price the cart, delivered.
   *
   * A read in every sense that matters, but a POST because pricing runs the
   * real checkout cascade rather than summing line items.
   *
   * Returns `{ data, meta }` — `data` is the quote, `meta.checkoutUrl` is
   * where the person finishes. `data.taxComplete === false` means there is no
   * saved delivery address, so the total is a FLOOR. Say so in your UI.
   *
   * `data.shippingOptions` lists each seller's shipping services (Standard,
   * Expedited, international…) priced as they would be charged, and
   * `data.shippingServiceBySeller` the one this quote used (default: the
   * cheapest). Pass `shippingServiceBySeller` to price a different speed; an
   * id the seller doesn't offer to the destination is a 400.
   *
   * Requires `buyer:cart:read`.
   */
  quote(opts: IdempotencyOpts & { shippingServiceBySeller?: Record<string, string> } = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/buyer/cart/quote',
      ...(opts.shippingServiceBySeller ? { body: { shippingServiceBySeller: opts.shippingServiceBySeller } } : {}),
      idempotencyKey: opts.idempotencyKey,
    });
  }
}

/**
 * Your saved cards: brand, last 4, expiry and the default. Never card data,
 * and no way to add one (that happens on Crossly, with you present). The ids
 * are what checkout and auction bids take as `paymentMethodId`.
 */
export class PaymentMethodsResource {
  constructor(private http: BuyerHttpClient) {}

  /** Saved cards, the default first. Requires `buyer:payment-methods:read`. */
  list() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/buyer/payment-methods' });
  }

  /** Make one of your saved cards the default. Requires `buyer:payment-methods:write`. */
  setDefault(id: string) {
    return this.http.request<JsonObject>({ method: 'PUT', path: `/v1/buyer/payment-methods/${encodeURIComponent(id)}/default` });
  }
}

/** Saved lists. Rename, share, delete and remove an item come from `BuyerWishlistsResource` (./resources/lists.ts). */
export class WishlistsResource extends BuyerWishlistsResource {
  /** The buyer's wishlists. Requires `buyer:wishlist:read`. */
  list() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/buyer/wishlists' });
  }

  /** What is on one wishlist; each item carries `priceAtAddCents`, its price when it was saved (null for older items). Requires `buyer:wishlist:read`. */
  items(id: string, params: PaginationParams = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/buyer/wishlists/${encodeURIComponent(id)}/items`,
      query: params,
    });
  }

  /** Create a wishlist. Requires `buyer:wishlist:write`. */
  create(body: { name: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/buyer/wishlists',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Add a listing to a wishlist. Requires `buyer:wishlist:write`. */
  addItem(id: string, body: { listingSlug: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/buyer/wishlists/${encodeURIComponent(id)}/items`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}

/** Negotiation. Your offers and answering a seller's counter come from `BuyerOffersResource` (./resources/commerce.ts). */
export class OffersResource extends BuyerOffersResource {
  /**
   * Offer a price on a listing.
   *
   * Spends nothing: a seller accepting leaves the buyer to complete checkout
   * themselves. The server refuses an offer at or above the asking price — at
   * that point it is a purchase, not a negotiation — and refuses one on your
   * own listing.
   *
   * Pass an idempotency key, and understand what it means here: a retried
   * offer WITHOUT one is a second offer to the seller, not a duplicate no-op.
   *
   * Requires `buyer:offers:write`.
   */
  make(
    body: { listingSlug: string; amountCents: number; message?: string },
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/buyer/offers',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}

/**
 * Comparison shopping signal, and what Crossly derives from it.
 *
 * Consent-gated and deliberately narrow. See `report` for the exact sentence
 * the consent screen shows, and note that the request shape ENFORCES it —
 * there is no field for a page URL.
 */
export class ActivityResource {
  constructor(private http: BuyerHttpClient) {}

  /**
   * Tell Crossly what your user is looking at, and get our answer back.
   *
   * Requires `buyer:activity:write`, which reads on the consent screen as
   * "remember the items you compare while shopping: the product identifier,
   * the store domain and its price. Never the page address or its contents."
   *
   * The shape enforces that sentence: there is no field for a URL, and
   * `retailHost` is REFUSED rather than quietly trimmed if you send one. Pass
   * `target.com`, not `https://target.com/p/123`.
   *
   * Returns the same comparison the Scout extension renders, so an integration
   * gets the answer and contributes the signal in one call.
   */
  report(
    body: {
      namespace: ActivityNamespace;
      value: string;
      /** Bare domain, e.g. `target.com`. A full URL is a 400, by design. */
      retailHost?: string;
      pagePriceCents?: number;
      pageCurrency?: string;
    },
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/buyer/activity',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** What this buyer has compared lately. Requires `buyer:activity:read`. */
  list() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/buyer/activity' });
  }

  /**
   * The shopping profile derived from that activity.
   *
   * Derived, never declared — there is no preferences form anywhere, because
   * people are bad at describing what they buy and worse at maintaining a
   * profile they filled in once.
   *
   * `matchRate` is the share of this person's searches Crossly could answer. A
   * low number is an inventory problem rather than a personalisation one,
   * which is why it sits in the same object.
   *
   * Requires `buyer:activity:read`.
   */
  preferences() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/buyer/preferences' });
  }
}

/**
 * Your Crossly shopping agent: say what you want, get real listings, critique
 * them ("cheaper", "more like #2", "no logos") and it searches again.
 *
 * Talking to it needs `buyer:agent:write`. What it DOES for you needs that
 * action's own scope as well (save `buyer:wishlist:write`, cart
 * `buyer:cart:write`, alert `buyer:monitors:write`, offers
 * `buyer:offers:write`, registry `buyer:wishlist:write`) — asked for in words or
 * through `act`, the same check. It never charges: a "buy" returns a QUOTE, completed
 * by the checkout endpoint that carries your key's spending limit.
 */
export class AgentResource {
  constructor(private http: BuyerHttpClient) {}

  /** Your conversations, newest first. */
  sessions() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/buyer/agent/sessions' });
  }

  /** Start a conversation. */
  start() {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/buyer/agent/sessions' });
  }

  /** One conversation: its brief and turns, options re-read live. */
  get(id: string) {
    return this.http.request<JsonObject>({ method: 'GET', path: `/v1/buyer/agent/sessions/${encodeURIComponent(id)}` });
  }

  /** Delete a conversation. */
  remove(id: string) {
    return this.http.request<JsonObject>({ method: 'DELETE', path: `/v1/buyer/agent/sessions/${encodeURIComponent(id)}` });
  }

  /**
   * Say something: what you want, or a critique of the options. Returns the
   * reply and new numbered options. `imageBase64` (a photo, ideally downscaled
   * to ~1024px) finds things that look like it; `text` may then be empty.
   */
  say(id: string, text: string, opts: { imageBase64?: string } = {}) {
    return this.http.request<JsonObject>({ method: 'POST', path: `/v1/buyer/agent/sessions/${encodeURIComponent(id)}/turns`, body: { text, ...(opts.imageBase64 ? { imageBase64: opts.imageBase64 } : {}) } });
  }

  /** Like or dislike an option (null clears); the next search leans toward likes and drops dislikes. */
  react(id: string, body: { slug: string; reaction: 'like' | 'dislike' | null }) {
    return this.http.request<JsonObject>({ method: 'POST', path: `/v1/buyer/agent/sessions/${encodeURIComponent(id)}/react`, body });
  }

  /**
   * Act on an option: save, cart, alert, registry (add to your gift registry),
   * price (a real-sales price check), offer / offer_confirm (an offer with no
   * amount comes back with one suggested from recent sales), or buy (a quote only).
   */
  act(id: string, body: { type: 'save' | 'cart' | 'alert' | 'registry' | 'price' | 'offer' | 'offer_confirm' | 'buy'; slug?: string; amountCents?: number }) {
    return this.http.request<JsonObject>({ method: 'POST', path: `/v1/buyer/agent/sessions/${encodeURIComponent(id)}/act`, body });
  }
}

/**
 * Product passports (docs/PASSPORTS.md §6.4): what a passport's QR sticker or NFC tag opens, and claiming one as the
 * item's new owner. Never who owned it or for how much.
 */
export class PassportsResource {
  constructor(private http: BuyerHttpClient) {}

  /**
   * Verify an item by its passport code: the item, the verdict (`verified`, `unbound`, `tag_mismatch`, `revoked`)
   * with its checks, and the history. Pass `uid` (the NFC tag UID read from the tag in hand) to fill `tag_matches`.
   *
   * Requires `buyer:catalog:read`.
   */
  get(code: string, opts: { uid?: string } = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/buyer/passports/${encodeURIComponent(code)}`,
      query: opts.uid ? { uid: opts.uid } : {},
    });
  }

  /**
   * Claim a passport as its current owner: the buyer of its latest Crossly sale needs nothing else; after a sale on
   * another marketplace pass the `transferCode` from the card in the box (or the tag's `tagUid`).
   *
   * Requires `buyer:activity:write`.
   */
  claim(code: string, body: { transferCode?: string; tagUid?: string } = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/buyer/passports/${encodeURIComponent(code)}/claim`,
      body,
    });
  }
}
