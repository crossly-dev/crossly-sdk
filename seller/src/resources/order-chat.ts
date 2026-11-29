import type { HttpClient, IdempotencyOpts } from './_shared.js';

/** One message of an order's chat, whatever the marketplace. */
export interface OrderChatMessage {
  /** Stable per message: re-reading the thread returns the same id. */
  id: string;
  sender: 'buyer' | 'seller' | 'platform';
  body: string;
  /** ISO 8601. */
  sentAt: string;
  /** Image URLs on the marketplace's CDN; absent when the message has none. */
  attachments?: string[];
}

/** An order's chat thread, the same shape for every marketplace. Oldest message first. */
export interface OrderChatThread {
  /** The Crossly order id. */
  orderId: string;
  platform: string;
  messages: OrderChatMessage[];
  /** Whether `send` works on this order (the marketplace lets the seller write into this thread). */
  canSend: boolean;
}

/**
 * A marketplace's per-order buyer chat (separate from listing / bundle comments): `/v1/orders/:id/order-chat`.
 * Available where the platform's order-chat capability says so (Poshmark today); any other order gets a 409.
 * Reached as `client.orders.orderChat`.
 */
export class OrderChatResource {
  constructor(private http: HttpClient) {}

  /** The order's chat thread. No thread yet = no messages. */
  list(id: string) {
    return this.http.request<OrderChatThread>({
      method: 'GET',
      path: `/v1/orders/${encodeURIComponent(id)}/order-chat`,
    });
  }
  /** Send a message (1-2000 characters) to the order's chat. Mirrored into the Crossly inbox. */
  send(id: string, body: { body: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<{ ok: true }>({
      method: 'POST',
      path: `/v1/orders/${encodeURIComponent(id)}/order-chat`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
