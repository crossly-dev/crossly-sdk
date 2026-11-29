import type { HttpClient, JsonObject, IdempotencyOpts } from './_shared.js';
import type { CreateSandboxSimulateOrderResponse } from '../generated/api-types.js';

/** Mutation options in the sandbox: an idempotency key, and the failure to inject. */
export interface SandboxOpts extends IdempotencyOpts {
  simulate?: SandboxSimulate;
}

/**
 * The developer sandbox (`/v1/sandbox/*`): works with SANDBOX credentials only
 * (your app's sandbox client, authorized as one of your sandbox sellers). A live
 * token gets 403 `sandbox_only`. Every simulation runs Crossly's real pipeline,
 * so your webhooks receive real-shaped events: `order.created`, `sale.detected`,
 * `order.cancelled`, `refund.issued`, `order.delivered`, `listing.created`, ...
 *
 * Failure injection: pass `{ simulate }` in a call's options (it sends
 * `Crossly-Sandbox-Simulate`) and every simulated marketplace call that request
 * causes fails that way. Any SDK call accepts it through `request({ sandboxSimulate })`.
 *
 * Docs: https://crossly.net/docs/api-app-sandbox
 */
export type SandboxSimulate = 'none' | 'rate_limited' | 'platform_error';

export interface SandboxAddress {
  name: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  zip: string;
  /** ISO 3166-1 alpha-2, e.g. "US". */
  country: string;
  phone?: string;
}

export interface SandboxOrderLine {
  /** A listing id, or give `sku`. */
  listingId?: string;
  sku?: string;
  quantity?: number;
  /** Dollars; defaults to the channel's listed price. */
  unitPrice?: number;
}

export interface SimulateOrderInput {
  lines: SandboxOrderLine[];
  /** The channel the order comes from ("crossly" for Crossly's shop, "ebay", ...). Default: Crossly's shop when every line is on it. */
  platform?: string;
  /** "delayed": the order arrives without the buyer's address; it lands a few seconds later (or call `addressArrived`). */
  address?: 'inline' | 'delayed';
  buyer?: { username?: string; email?: string; address?: SandboxAddress };
  shippingCharged?: number;
}

export type SimulatedOrder = CreateSandboxSimulateOrderResponse;

export interface SandboxInventoryChange {
  inventoryItemId?: string;
  sku?: string;
  mode: 'set' | 'increase' | 'decrease';
  value: number;
}

export class SandboxResource {
  constructor(private http: HttpClient) {}

  /** The sandbox seller this token acts on, its simulated channels and the failure modes. */
  info() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/sandbox' });
  }

  /** Restore the sandbox seller to its seed. Your grant and webhook subscriptions are kept. */
  reset(opts: SandboxOpts = {}) {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/sandbox/reset', idempotencyKey: opts.idempotencyKey, sandboxSimulate: opts.simulate });
  }

  /** A sale through the real sale pipeline: one line or several, from a marketplace or Crossly's shop. */
  simulateOrder(body: SimulateOrderInput, opts: SandboxOpts = {}) {
    return this.http.request<SimulatedOrder>({ method: 'POST', path: '/v1/sandbox/simulate/order', body, idempotencyKey: opts.idempotencyKey, sandboxSimulate: opts.simulate });
  }

  /** The buyer or the marketplace cancels (order.cancelled). */
  simulateCancellation(body: { orderId: string; reason?: string }, opts: SandboxOpts = {}) {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/sandbox/simulate/order.cancelled', body, idempotencyKey: opts.idempotencyKey, sandboxSimulate: opts.simulate });
  }

  /** A full or partial refund (refund.issued). */
  simulateRefund(body: { orderId: string; amount?: number; reason?: string }, opts: SandboxOpts = {}) {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/sandbox/simulate/refund', body, idempotencyKey: opts.idempotencyKey, sandboxSimulate: opts.simulate });
  }

  /** The carrier delivers a shipped order (order.delivered). */
  simulateDelivery(body: { orderId: string }, opts: SandboxOpts = {}) {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/sandbox/simulate/order.delivered', body, idempotencyKey: opts.idempotencyKey, sandboxSimulate: opts.simulate });
  }

  /** The buyer address of an order simulated with `address: "delayed"` arrives now (`order.address_available`). */
  addressArrived(body: { orderId: string; address?: SandboxAddress }, opts: SandboxOpts = {}) {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/sandbox/simulate/order.address', body, idempotencyKey: opts.idempotencyKey, sandboxSimulate: opts.simulate });
  }

  /** A listing sells out on a marketplace with no order (stock moves, the other channels delist). */
  simulateSoldOut(body: { listingId: string; platform: string }, opts: SandboxOpts = {}) {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/sandbox/simulate/listing.sold_out', body, idempotencyKey: opts.idempotencyKey, sandboxSimulate: opts.simulate });
  }

  /** A stock change, pushed to every channel. */
  simulateInventory(body: SandboxInventoryChange, opts: SandboxOpts = {}) {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/sandbox/simulate/inventory', body, idempotencyKey: opts.idempotencyKey, sandboxSimulate: opts.simulate });
  }

  /** The simulated marketplaces' call log. Envelope: `{ data }`. */
  events(params: { limit?: number } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/sandbox/events', query: params });
  }
}
