import type { HttpClient } from './_shared.js';

/** One order waiting to be shipped, as a glance lists it: flat, every field always present (null when unknown). */
export interface GlanceOrder {
  id: string;
  /** Title of the listing that sold, at most 64 characters. */
  title: string | null;
  sku: string | null;
  /** The sale price in integer cents of `currency`; null while the sale's details are pending. */
  priceCents: number | null;
  /** ISO 4217, upper-case, never null: the currency priceCents is in. It is the order's own and can differ per order. */
  currency: string;
  quantity: number;
  /** Marketplace id (ebay, poshmark...). */
  platform: string;
  /** needs_fulfillment, label_purchased or late_shipment. */
  status: string;
  /** The buyer's name, else their marketplace username. */
  buyer: string | null;
  /** "City, ST", else "City, Country". Never a street address. */
  shipTo: string | null;
  /** The order number to show. */
  reference: string | null;
  /** ISO 8601. */
  createdAt: string;
  /** ISO 8601 ship-by deadline; null when there is none. */
  shipByAt: string | null;
}

/** The answer of GET /v1/glance. A part whose scope the token does not hold is null. */
export interface Glance {
  /** ISO 4217, upper-case: your store currency, the one `revenue` is in. An order carries its own `currency`. */
  currency: string;
  /** Sales of the revenue window left out of `revenue`: their currency has no exchange rate. Normally 0. */
  unconvertedSales: number;
  /**
   * Net sales of the last `days` calendar days in integer cents of `currency`, every sale converted at the exchange
   * rate of its own day (`analytics:read`).
   */
  revenue: { days: number; netSalesCents: number } | null;
  /** Orders waiting to be shipped (`orders:read`). */
  toShip: number | null;
  /** Unread conversations plus unread offers (`inbox:read`). */
  unread: number | null;
  /** The newest orders waiting to be shipped, newest first (`orders:read`). */
  orders: GlanceOrder[] | null;
  /** When the answer was computed (ISO 8601). */
  generatedAt: string;
}

export interface GlanceParams {
  /** How many to-ship orders to list, 0-20. Default 12; 0 = the numbers only. */
  orders?: number;
  /** IANA time zone for the revenue day boundaries. Default UTC. */
  tz?: string;
}

/**
 * The glance: 30-day net sales, orders to ship, unread messages and a short to-ship list in one small response
 * (about 4.5 KB with 12 orders), made for watch faces and home-screen widgets. The same numbers as
 * `analytics.summary({ days: 30 })`, `orders.counts()` and `inbox.counts()`.
 */
export class GlanceResource {
  constructor(private http: HttpClient) {}

  /** Read the glance. Needs any of `analytics:read`, `orders:read`, `inbox:read`; a part the token may not read is null. */
  get(params: GlanceParams = {}) {
    return this.http.request<Glance>({ method: 'GET', path: '/v1/glance', query: params });
  }
}
