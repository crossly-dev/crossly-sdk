/** Order refund shapes (split from ./orders.ts, 650-line cap). Money in dollars. */

/** What a refund on an order may be (GET /v1/orders/:id/refund-options). */
export interface OrderRefundOptions {
  orderId: string;
  platform: string;
  supported: boolean;
  full: boolean;
  partial: boolean;
  /** `total`: a partial up to what the buyer paid. `item`: up to the item price only. */
  partialCap: 'total' | 'item' | null;
  beforeShipment: boolean;
  /** The platform's own reason keys; when present a refund's reason must be one of them. */
  reasons: Array<{ key: string; label: string }> | null;
  comment: boolean;
  /** The platform's refund IS cancelling the sale (Mercari): full only, the order closes. */
  cancelsSale: boolean;
  /** No refund once the order completes (Mercari). */
  untilCompleted: boolean;
  /** `untilCompleted` and the order has completed: refund on the marketplace instead. */
  windowClosed: boolean;
  /** What the platform does not allow, in one line (e.g. no partial refunds), or null. */
  note: string | null;
}

/** One refund on an order. Money in dollars. */
export interface OrderRefund {
  id: string;
  orderId: string;
  amount: number;
  /** ISO 4217, upper case: the order's sale currency, which `amount` is in. Absent from an older api. */
  currency?: string;
  full: boolean;
  reason: string | null;
  lineItems: Array<{ orderId?: string; quantity: number; amount?: number }> | null;
  /** unverified: Crossly could not confirm it with the marketplace; still counts against what is left. Resolve it. */
  status: 'pending' | 'reconciling' | 'succeeded' | 'failed' | 'unverified';
  platform: string;
  platformRefundId: string | null;
  error: string | null;
  source: 'api' | 'cancel';
  createdAt: string;
  completedAt: string | null;
}
