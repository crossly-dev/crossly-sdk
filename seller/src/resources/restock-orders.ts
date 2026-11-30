import type { HttpClient, JsonObject, IdempotencyOpts } from './_shared.js';

/** draft: being written. ordered: sent, units can be received. received: everything came in. closed: done. */
export type RestockOrderStatus = 'draft' | 'ordered' | 'received' | 'closed';

export interface RestockOrder {
  id: string;
  storeId: string | null;
  supplierName: string;
  /** The supplier's Crossly account, when it is a wholesaler that accepts Crossly Funding. */
  supplierUserId: string | null;
  reference: string | null;
  status: RestockOrderStatus;
  subtotalCents: number;
  shippingCents: number;
  /** Lines plus shipping. */
  totalCents: number;
  fundingDrawId: string | null;
  note: string | null;
  expectedAt: string | null;
  lineCount: number;
  unitsOrdered: number;
  unitsReceived: number;
  orderedAt: string | null;
  receivedAt: string | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RestockOrderLine {
  id: string;
  inventoryItemId: string | null;
  newItem: { title: string; sku?: string | null } | null;
  title: string;
  sku: string | null;
  image: string | null;
  qty: number;
  unitCostCents: number;
  receivedQty: number;
  outstandingQty: number;
  shippingShareCents: number;
  /** Unit cost plus the shipping share per unit: what each unit is received at. */
  landedUnitCostCents: number;
}

/** A line: an existing item, or a new one created on its first receipt. */
export type RestockOrderLineInput =
  | { inventoryItemId: string; qty: number; unitCostCents: number }
  | { newItem: { title: string; sku?: string | null }; qty: number; unitCostCents: number };

export interface RestockOrderCreate {
  supplierName: string;
  supplierUserId?: string | null;
  reference?: string | null;
  shippingCents?: number;
  note?: string | null;
  /** 'YYYY-MM-DD'. */
  expectedAt?: string | null;
  lines: RestockOrderLineInput[];
  /** Create it already sent. Default draft. */
  status?: 'draft' | 'ordered';
}

export interface RestockOrderUpdate extends Partial<Omit<RestockOrderCreate, 'status'>> {
  /** ordered: send a draft. closed: finish an open order. */
  status?: 'ordered' | 'closed';
}

export interface RestockOrderReceive {
  lines: Array<{ lineId: string; qty: number }>;
  note?: string | null;
  /** Push the new quantities to the marketplaces. Default true. */
  syncMarketplaces?: boolean;
}

export interface RestockOrderPay {
  /** The APR from `funding.quoteDraw` (POST /v1/funding/draws/quote). */
  acceptedAprBps: number;
  /** Needed when the supplier has no Crossly account. */
  invoiceRef?: string | null;
  invoiceUrl?: string | null;
}

// ─── Restock purchase orders ────────────────────────────────────────────────
//
// Buy stock from a supplier: lines with a unit cost, plus shipping split into a landed cost. Receiving brings units
// into stock, moves each item's cost to the weighted average, posts the receipt to Books as Inventory purchases and
// pushes the new quantities to the marketplaces. An order can be paid with Crossly Funding.

export class RestockOrdersResource {
  constructor(private http: HttpClient) {}

  /** The store's orders, newest first. Envelope: `{ data }`. */
  list(opts: { status?: RestockOrderStatus; limit?: number } = {}) {
    const query: Record<string, string> = {};
    if (opts.status) query.status = opts.status;
    if (opts.limit !== undefined) query.limit = String(opts.limit);
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/restock-orders',
      query: Object.keys(query).length > 0 ? query : undefined,
    });
  }

  /** One order with its lines and receipts. Envelope: `{ data: { order, lines, receipts } }`. */
  get(orderId: string) {
    return this.http.request<JsonObject>({ method: 'GET', path: `/v1/restock-orders/${encodeURIComponent(orderId)}` });
  }

  create(body: RestockOrderCreate, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/restock-orders', body, idempotencyKey: opts.idempotencyKey });
  }

  /** Edit, send (`status: 'ordered'`) or close (`status: 'closed'`). */
  update(orderId: string, body: RestockOrderUpdate, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PATCH',
      path: `/v1/restock-orders/${encodeURIComponent(orderId)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Delete a draft. */
  delete(orderId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/restock-orders/${encodeURIComponent(orderId)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Receive units into stock. 400 `restock_order_receive_invalid` for more than a line still has due. */
  receive(orderId: string, body: RestockOrderReceive, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/restock-orders/${encodeURIComponent(orderId)}/receive`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Pay the order total with Crossly Funding (needs `funding:write`). */
  payWithFunding(orderId: string, body: RestockOrderPay, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/restock-orders/${encodeURIComponent(orderId)}/pay-with-funding`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
