import type { HttpClient, IdempotencyOpts, JsonObject } from './_shared.js';

/** One order's outcome in a bulk message / status call. */
export interface BulkOrderOutcome {
  orderId: string;
  ok: boolean;
  /** bulk message: how it went (the order's channel, its existing conversation, or the managing app). */
  via?: 'order' | 'conversation' | 'relay';
  error?: string;
  code?: string;
}

export interface BulkMessageResult {
  results: BulkOrderOutcome[];
  summary: { total: number; sent: number; failed: number };
}

export interface BulkStatusResult {
  updated: number;
  skipped: number;
  results: BulkOrderOutcome[];
}

export interface BulkCancelResult {
  /** True when nothing was cancelled (confirm was not set). */
  preview: boolean;
  eligible: Array<{ orderId: string; orderNumber: string | null; platform: string; reasons: string[] }>;
  ineligible: Array<{ orderId: string; orderNumber: string | null; platform: string | null; reason: string }>;
  results?: Array<{ orderId: string; ok: boolean; platformCancel?: string; refundAmount?: number; error?: string; code?: string }>;
  summary: { total: number; eligible: number; ineligible: number; cancelled: number; failed: number };
}

/**
 * The shipping-day bulk verbs on a selection of orders (Crossly order ids). Reached as `client.orders.bulk`.
 * The table-only bulk verbs (delete, mark shipped, mark disputed, export) stay on `client.orders`.
 */
export class OrdersBulkResource {
  constructor(private http: HttpClient) {}

  /**
   * Message the buyers of up to 100 orders. Pass `body` or a saved reply's `templateId`; `{buyer}`, `{item}`,
   * `{price}` and `{tracking}` are filled per order, and an order that cannot fill one is reported, not sent.
   */
  message(
    body: { orderIds: string[]; body?: string; templateId?: string; subject?: string },
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<BulkMessageResult>({
      method: 'POST',
      path: '/v1/orders/bulk-message',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Mark shipped orders delivered (up to 500). Closed or unshipped orders are skipped with the reason. */
  markDelivered(orderIds: string[], opts: IdempotencyOpts = {}) {
    return this.http.request<BulkStatusResult>({
      method: 'POST',
      path: '/v1/orders/bulk-mark-delivered',
      body: { orderIds },
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Mark orders completed (up to 500). Closed or unshipped orders (other than local pickup) are skipped. */
  markCompleted(orderIds: string[], opts: IdempotencyOpts = {}) {
    return this.http.request<BulkStatusResult>({
      method: 'POST',
      path: '/v1/orders/bulk-mark-completed',
      body: { orderIds },
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** One PDF of the orders' existing labels (up to 100) in one paper size. Buys nothing. */
  reprintLabels(body: { orderIds: string[]; size?: '4x6' | 'letter' | 'a4' | 'native'; flip?: boolean }) {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/orders/bulk-reprint-labels', body });
  }

  /**
   * Cancel up to 100 orders in two steps: without `confirm` it only checks (eligible / ineligible with the reason);
   * with `confirm: true` it cancels the eligible ones. Crossly-marketplace orders refund their buyer (`refund`,
   * default true; the token also needs orders:refund).
   */
  cancel(
    body: { orderIds: string[]; reason?: string; refund?: boolean; confirm?: boolean },
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<BulkCancelResult>({
      method: 'POST',
      path: '/v1/orders/bulk-cancel',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
