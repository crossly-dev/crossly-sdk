import type { HttpClient, JsonObject, IdempotencyOpts } from './_shared.js';
import type { CreateOfferRespondRequest } from '../generated/api-types.js';

export type OfferStatus =
  | 'pending'
  | 'accepted'
  | 'declined'
  | 'countered'
  | 'expired'
  | 'withdrawn';

export interface OfferItem {
  slug: string;
  title: string | null;
  priceCents: number;
  /** False once the seller delists it — an offer covering it can no longer be redeemed. */
  active: boolean;
}

export interface Offer {
  id: string;
  status: OfferStatus;
  /** What the buyer offered for the WHOLE set. */
  amountCents: number;
  /** ISO 4217, upper-case: the currency of the amounts. Crossly Shop offers are US dollars. */
  currency: string;
  /**
   * Sum of the items' asking prices at the moment the offer was made.
   * Snapshotted, so it still reflects what the buyer responded to after the
   * listings are edited. Null on offers predating bundles.
   */
  listedTotalCents: number | null;
  /** True when the offer covers more than one listing. */
  isBundle: boolean;
  items: OfferItem[];
  message: string | null;
  /** Set on a counter-offer, pointing at the offer it answers. */
  parentOfferId: string | null;
  expiresAt: string;
  decidedAt: string | null;
  /** Set once an accepted offer has actually been paid for. */
  consumedAt: string | null;
  createdAt: string;
}

/** Where an offer floor came from: the listing, its item, or break-even on cost (null = no floor). */
export type OfferFloorSource = 'listing' | 'item' | 'break_even' | null;

/** What `respond` answers: the new status and the seller's floor for that listing (null for a bundle). */
export interface OfferRespondResult {
  ok: true;
  status: 'accepted' | 'declined' | 'countered';
  /** Set on a counter: the child offer carrying your price. */
  counterOfferId?: string;
  /** Your floor for the listing, gross cents; null when none is set or the offer is a bundle. */
  floorCents: number | null;
  floorSource: OfferFloorSource;
}

export type OfferRespond = CreateOfferRespondRequest;

// ─── Offers on your Crossly marketplace listings ────────────────────────────
//
// Separate from `comms.offer()` / `comms.offerAction()`, which act on offers
// attached to a CONVERSATION on an external marketplace. Crossly-native offers
// are standalone and a buyer can build one covering several listings at once,
// which a conversation-scoped, single-listing shape cannot express.

/** One row of `GET /v1/offers/received`. Amounts are cents of `currency`; times are ISO 8601. */
export interface ReceivedOffer {
  id: string;
  /** The marketplace id the offer was made on. */
  platform: string;
  listingId: string | null;
  title: string | null;
  offerCents: number;
  counterCents: number | null;
  /**
   * ISO 4217, upper-case, never null: the currency offerCents and counterCents are in, i.e. the currency of the
   * listing on that marketplace (USD when nothing says otherwise).
   */
  currency: string;
  /** open | accepted | declined | expired | countered. */
  status: string;
  receivedAt: string;
  expiresAt: string | null;
  /** When Crossly recorded the offer: the order of the list. */
  createdAt: string;
  /**
   * The buyer conversation the offer was made in: the id `comms.offer()` (POST /v1/inbox/{id}/offer) takes. Null when
   * the offer names no conversation of yours.
   */
  conversationId: string | null;
  /** For an offer on your own Crossly shop: the id `offers.respond()` takes (not this row's `id`). Null otherwise. */
  crosslyOfferId: string | null;
  /**
   * How to answer it: `conversation` (with `conversationId`), `crossly_offer` (with `crosslyOfferId`), or `none` (not
   * answerable through the API: answer it on the marketplace). Never match an offer to a conversation by listing or
   * amount.
   */
  answerVia: 'conversation' | 'crossly_offer' | 'none';
}

export class OffersResource {
  constructor(private http: HttpClient) {}

  /**
   * List buyer offers on your Crossly marketplace listings, newest first.
   * Envelope: `{ offers }`.
   */
  list(params: { status?: OfferStatus; limit?: number } = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/offers',
      query: params,
    });
  }

  /**
   * Every offer a buyer made on your listings, on ANY marketplace, newest recorded first: id, platform, listingId,
   * title, offerCents, counterCents, currency, status, receivedAt, expiresAt, createdAt, conversationId, crosslyOfferId, answerVia
   * (which route answers it, and with which id). Ordered by `createdAt` (when Crossly
   * recorded the offer), then id: pass the `createdAt` of the newest row you have seen as `createdSince` to read what
   * is new. Envelope: `{ data, pagination }`. Scope `inbox:read`.
   */
  received(params: { page?: number; limit?: number; platform?: string; createdSince?: string } = {}) {
    return this.http.request<JsonObject & { data: ReceivedOffer[] }>({
      method: 'GET',
      path: '/v1/offers/received',
      query: params,
    });
  }

  /**
   * Accept, decline, or counter a pending offer.
   *
   * Accepting grants the buyer a one-time right to buy every covered item at
   * the agreed price. Countering opens a child offer over the SAME item set.
   */
  respond(id: string, body: OfferRespond, opts: IdempotencyOpts = {}) {
    return this.http.request<OfferRespondResult>({
      method: 'POST',
      path: `/v1/offers/${encodeURIComponent(id)}/respond`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
