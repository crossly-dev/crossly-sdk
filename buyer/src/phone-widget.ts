/**
 * The glance the Crossly Shop app's phone widgets show, on the Buyer API: the orders worth watching, the watched
 * and wishlisted items that got cheaper, a few of today's deals and the next drop. One small, read-only answer, cached for five
 * minutes on the server. Scope: `buyer:orders:read`; the price-drops section is filled only when the token also
 * holds `buyer:wishlist:read` (without it the section is empty, the rest still answers). Spends nothing.
 */
import type { BuyerHttpClient } from './client.js';

/** Where a parcel is. `problem` covers a returned, failed or excepted shipment. */
export type WidgetOrderStage = 'processing' | 'shipped' | 'in_transit' | 'out_for_delivery' | 'delivered' | 'problem';

export interface WidgetOrder {
  /** The purchase id (the app's /orders/<id>). */
  id: string;
  orderNumber: string;
  title: string;
  thumbnail: string | null;
  stage: WidgetOrderStage;
  carrier: string | null;
  /** The carrier's own latest line, when there is one. */
  statusDetail: string | null;
  /** The day it should arrive, YYYY-MM-DD, when known. */
  estimatedDelivery: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  appPath: string;
  webUrl: string;
}

export interface WidgetPriceDrop {
  slug: string;
  title: string;
  thumbnail: string | null;
  /** Where you saved it: your watchlist, or one of your wishlists. */
  source: 'watchlist' | 'wishlist';
  /** The wishlist it is on (`source: 'wishlist'`), else null. */
  wishlistId: string | null;
  wishlistName: string | null;
  /** The price when you started watching it or saved it to the wishlist, in cents. */
  wasCents: number;
  nowCents: number;
  dropCents: number;
  appPath: string;
  webUrl: string;
}

export interface WidgetDeal {
  slug: string;
  title: string;
  thumbnail: string | null;
  priceCents: number;
  /** The price it is marked down from, in cents. */
  wasCents: number;
  appPath: string;
  webUrl: string;
}

export interface WidgetDrop {
  id: string;
  name: string;
  sellerName: string | null;
  coverImageUrl: string | null;
  dropAt: string;
  appPath: string;
  webUrl: string;
}

export interface PhoneWidgetSummary {
  asOf: string;
  currency: 'USD';
  /** Up to three, most pressing first; `activeCount` is how many there are in all. */
  orders: { activeCount: number; items: WidgetOrder[] };
  /** Up to three, biggest saving first; `count` is how many dropped in all. */
  priceDrops: { count: number; items: WidgetPriceDrop[] };
  deals: { items: WidgetDeal[]; nextDrop: WidgetDrop | null };
  refreshAfterSeconds: number;
  links: { ordersPath: string; priceDropsPath: string; dealsPath: string; webUrl: string };
}

export class PhoneWidgetResource {
  constructor(private http: BuyerHttpClient) {}

  /** The summary the phone widgets show. Ask again no sooner than `refreshAfterSeconds`. */
  summary() {
    return this.http.request<{ data: PhoneWidgetSummary }>({ method: 'GET', path: '/v1/buyer/widget/summary' });
  }
}
