/**
 * The buyer glance on the Buyer API: what a shopper's watch shows, in one small answer (about 3 KB). The orders on
 * the way, the offers waiting on you, saved items that got cheaper, the unread count and one headline. Read only,
 * built once per person and reused for two minutes on the server.
 *
 * Each section needs its own scope and is `null` without it (the rest still answers): `orders` buyer:orders:read,
 * `offers` buyer:offers:read, `priceDrops` buyer:wishlist:read, `unreadMessages` buyer:profile:read. A token with
 * none of the four is refused (403). Unlike most Buyer API reads the answer has no `data` envelope: watches parse
 * it flat. Every field is always present; new fields and new enum values may be added, so ignore what you do not know.
 */
import type { BuyerHttpClient } from './client.js';

/** Where a parcel is. Draw a value you do not know as `in_transit`. */
export type GlanceOrderStage = 'processing' | 'shipped' | 'in_transit' | 'out_for_delivery' | 'delivered' | 'problem';

export interface GlanceOrder {
  /** The purchase id. */
  id: string;
  /** The order number to show. */
  reference: string;
  /** At most 64 characters. */
  title: string;
  stage: GlanceOrderStage;
  carrier: string | null;
  /** The day it should arrive, YYYY-MM-DD. */
  eta: string | null;
  /** The carrier's own latest line, at most 80 characters. */
  lastEvent: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
}

export interface GlanceOffer {
  id: string;
  /** `awaiting_you`: a seller's offer to answer. `to_pay`: accepted, not yet paid. Skip a kind you do not know. */
  kind: 'awaiting_you' | 'to_pay';
  title: string;
  itemCount: number;
  /** Integer cents of `currency`. */
  amountCents: number;
  listedCents: number | null;
  /** ISO 4217. Read it from the row; do not assume one currency. */
  currency: string;
  expiresAt: string;
}

export interface GlancePriceDrop {
  slug: string;
  title: string;
  source: 'watchlist' | 'wishlist';
  /** The wishlist's name (`source: 'wishlist'`), else null. */
  listName: string | null;
  wasCents: number;
  nowCents: number;
  dropCents: number;
  currency: string;
}

export interface GlanceHeadline {
  /**
   * order_out_for_delivery, order_problem, offer_to_pay, offer_awaiting_you, order_delivered, order_on_the_way,
   * price_drop, unread_messages, order_processing or none. Show `text` for a kind you do not know.
   */
  kind: string;
  /** English, ready to show, at most 80 characters. */
  text: string;
  title: string | null;
  count: number;
  ref: string | null;
}

export interface BuyerGlance {
  generatedAt: string;
  /** Wait this long before a background refresh. */
  refreshAfterSeconds: number;
  headline: GlanceHeadline;
  orders: { count: number; items: GlanceOrder[] } | null;
  offers: { awaitingYou: number; toPay: number; items: GlanceOffer[] } | null;
  priceDrops: { count: number; items: GlancePriceDrop[] } | null;
  unreadMessages: number | null;
}

export interface GlanceParams {
  /** How many orders to list (0 to 10, default 5). 0 = the count only. */
  orders?: number;
  /** How many offers and how many price drops to list, each (0 to 5, default 3). */
  limit?: number;
}

export class GlanceResource {
  constructor(private http: BuyerHttpClient) {}

  /** The glance. Ask again no sooner than `refreshAfterSeconds` from a background refresh. */
  get(params: GlanceParams = {}) {
    const query: Record<string, number> = {};
    if (params.orders !== undefined) query.orders = params.orders;
    if (params.limit !== undefined) query.limit = params.limit;
    return this.http.request<BuyerGlance>({ method: 'GET', path: '/v1/buyer/glance', query });
  }
}
