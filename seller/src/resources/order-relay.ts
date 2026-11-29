/**
 * ORDER relay: an app that reported an order (`item.sold`) on a marketplace
 * only it can reach receives ORDER commands (add/remove tracking, cancel,
 * refund, message the buyer) on the same command queue as listing commands,
 * and reports what happened to the order (`POST /v1/orders/events`). Mirrors
 * `@crosslister/shared/app-managed-listings` + `action-authority` (the SDK has
 * zero deps, so the types are restated). Scope: `orders:manage` on top of
 * `listings:manage`. Narrative: docs/APP-MANAGED-LISTINGS.md "Orders".
 */

export const ORDERS_MANAGE_SCOPE = 'orders:manage';

export type OrderCommandType = 'submit_tracking' | 'remove_tracking' | 'cancel_order' | 'refund_order' | 'message_buyer';
export const ORDER_COMMAND_TYPES: readonly OrderCommandType[] = ['submit_tracking', 'remove_tracking', 'cancel_order', 'refund_order', 'message_buyer'];

/** Per-type deadlines: ack within `ackMs` of issue, complete within `completeMs` of the ack. */
export const ORDER_COMMAND_DEADLINES: Record<OrderCommandType, { ackMs: number; completeMs: number }> = {
  submit_tracking: { ackMs: 15 * 60_000, completeMs: 2 * 3_600_000 },
  remove_tracking: { ackMs: 15 * 60_000, completeMs: 2 * 3_600_000 },
  cancel_order: { ackMs: 15 * 60_000, completeMs: 4 * 3_600_000 },
  refund_order: { ackMs: 15 * 60_000, completeMs: 24 * 3_600_000 },
  message_buyer: { ackMs: 15 * 60_000, completeMs: 3_600_000 },
};

/** Command payloads by type (command.payload). Amounts are major units. */
export interface SubmitTrackingPayload {
  trackingNumber: string;
  carrier: string;
  previousTrackingNumber?: string;
  platformOrderId: string | null;
}
export interface RemoveTrackingPayload {
  trackingNumber: string;
  carrier: string;
  platformOrderId: string | null;
}
export interface CancelOrderPayload {
  reason: string | null;
  platformOrderId: string | null;
}
export interface RefundOrderPayload {
  /** Crossly's refund request id (present when the refund came through the refund ledger). */
  refundId?: string;
  amount: number | null;
  full: boolean;
  reason: string | null;
  platformOrderId: string | null;
}
export interface MessageBuyerPayload {
  body: string;
  subject?: string | null;
  buyerUsername?: string | null;
  conversationId?: string;
  platformConversationId?: string | null;
  platformOrderId: string | null;
}

export type OrderEventType = 'order.shipped' | 'order.cancelled' | 'order.refunded' | 'order.delivered';

/** POST /v1/orders/events — keyed by the ids you sent on item.sold. */
export interface OrderEvent {
  type: OrderEventType;
  /** Idempotency key, unique per app (shared with listing events). */
  eventId: string;
  platform: string;
  platformOrderId: string;
  occurredAt?: string;
  /** order.shipped */
  tracking?: { number: string; carrier?: string };
  /** order.refunded: required. */
  platformRefundId?: string;
  /** order.refunded: required, major units. */
  amount?: number;
  /** order.cancelled */
  reason?: string;
}

export interface OrderEventResult {
  eventId: string;
  status: 'applied' | 'duplicate' | 'stale' | 'rejected';
  orderId: string | null;
  /** The open order command this event completed. */
  completedCommandId?: string | null;
  error?: { code: string; message: string };
}

export const ORDER_RELAY_WEBHOOK_EVENTS = [
  'order.tracking_requested',
  'order.cancel_requested',
  'order.refund_requested',
  'order.message_requested',
  'command.expired',
  'command.cancelled',
] as const;
export type OrderRelayWebhookEventType = (typeof ORDER_RELAY_WEBHOOK_EVENTS)[number];

// ── Action authority (seller-side view, also returned on /v1 order + listing payloads) ──

export type AuthorityRoute = 'direct' | 'cookie' | 'relay' | 'blocked';
export type AuthorityBlockedCode =
  | 'owned_by_other_app'
  | 'owned_by_other_tool'
  | 'platform_not_connected'
  | 'not_supported_on_platform'
  | 'relay_unavailable';
export type AuthorityRemedy = 'retry' | 'connect_platform' | 'take_over' | 'reclone' | 'do_it_on_platform_and_record';
export type ActionKind =
  | 'update'
  | 'delist'
  | 'relist'
  | 'submit_tracking'
  | 'remove_tracking'
  | 'cancel_order'
  | 'refund_order'
  | 'message_buyer'
  | 'fetch_address';

export interface AuthorityDecision {
  action: ActionKind;
  route: AuthorityRoute;
  owner: 'crossly' | 'app' | 'other_tool' | 'nobody';
  access: 'native' | 'api' | 'cookie' | 'app' | 'none';
  appId?: string;
  appName?: string;
  blockedCode?: AuthorityBlockedCode;
  remedies: AuthorityRemedy[];
  inFlight?: { commandId: string; state: 'pending' | 'acked'; handling: 'cancel_first' | 'confirm' } | null;
}

/** Code of the 409 that asks the seller to confirm acting over an acked app command (resend with `confirm: true`). */
export const AUTHORITY_CONFIRM_REQUIRED_CODE = 'app_command_in_flight';
