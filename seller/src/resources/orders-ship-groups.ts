import type { HttpClient, IdempotencyOpts } from './_shared.js';

/** One order in a ship-together group. Money is decimal dollars. */
export interface ShipGroupOrder {
  id: string;
  platform: string;
  platformOrderId: string | null;
  orderNumber: string | null;
  buyerUsername: string | null;
  itemTitle: string | null;
  quantity: number;
  shippingCharged: number | null;
  createdAt: string;
}

/** Unshipped orders that go to one buyer at one address (any marketplace): one parcel, one label. */
export interface ShipGroup {
  key: string;
  /** 'address': the same delivery address; 'buyer': the same buyer on one marketplace, no address yet. */
  matchedBy: 'address' | 'buyer';
  /** Get rates on this order (`client.orders.rates`), then `buyLabel` with that rateId. Null: none can carry it. */
  leadOrderId: string | null;
  parcelsSaved: number;
  /** The recipients' names differ: check before packing together. */
  namesDiffer: boolean;
  /** "Portland, OR 97201", never the street. */
  destination: string | null;
  orders: ShipGroupOrder[];
}

export interface ShipGroupLabelResult {
  key: string;
  leadOrderId: string;
  trackingNumber?: string;
  labelUrl?: string;
  carrier?: string;
  service?: string;
  members: Array<{ orderId: string; ok: boolean; trackingSubmitted?: boolean; error?: string }>;
  refunds: Array<{ orderId: string; ok: boolean; amount: number; error?: string }>;
}

/** Ship together (`/v1/orders/ship-groups`). Reached as `client.orders.shipGroups`. */
export class OrdersShipGroupsResource {
  constructor(private http: HttpClient) {}

  /** Every group in the to-ship queue, biggest first. */
  list() {
    return this.http.request<{ data: ShipGroup[] }>({ method: 'GET', path: '/v1/orders/ship-groups' });
  }

  /** One group; 404 once a member shipped or was cancelled. */
  get(key: string) {
    return this.http.request<{ data: ShipGroup }>({ method: 'GET', path: `/v1/orders/ship-groups/${encodeURIComponent(key)}` });
  }

  /**
   * Buy ONE label for the group with a rate quoted on its lead order for the combined parcel, and put its tracking on
   * every member (each marketplace is told). `refundShipping` refunds Crossly buyers the shipping the combined label
   * did not use (the token needs orders:refund). A short shipping wallet answers 402 like a single label.
   */
  buyLabel(
    key: string,
    body: { rateId: string; labelSize?: '4x6' | 'letter'; leadOrderId?: string; refundShipping?: boolean },
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<ShipGroupLabelResult>({
      method: 'POST',
      path: `/v1/orders/ship-groups/${encodeURIComponent(key)}/label`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
