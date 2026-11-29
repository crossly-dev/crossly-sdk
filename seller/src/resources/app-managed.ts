import type { HttpClient, IdempotencyOpts } from './_shared.js';
import { verifyWebhook, type VerifyOptions, type WebhookEvent } from '../webhooks.js';
import { ORDER_RELAY_WEBHOOK_EVENTS, type OrderCommandType, type OrderEvent, type OrderEventResult } from './order-relay.js';

export * from './order-relay.js';

/**
 * App-managed listings: an OAuth app that already lists a seller's items on a
 * marketplace LINKS them into Crossly instead of re-listing, reports what
 * happens to them (item.updated / ended / sold / relisted) and carries out the
 * commands Crossly sends back (delist / update / relist). Mirrors the contract
 * in `@crosslister/shared/app-managed-listings` (the SDK has zero deps, so the
 * types are restated here). Narrative guide: docs/APP-MANAGED-LISTINGS.md.
 *
 * Every call needs an app (OAuth) token with scope `listings:manage`
 * (management read: `listings:read`). The app's revenue share applies ONLY to
 * sales made on Crossly Shop, never to eBay or any other marketplace.
 */

export const MANAGE_SCOPE = 'listings:manage';
/** Bulk link / batch events accept at most this many items per request. */
export const APP_MANAGED_BATCH_MAX = 100;

export type ManagedChannel = 'direct' | 'relayed';
export type ManagedVerificationState = 'verified' | 'attested' | 'mismatch';
export type UnlinkedBy = 'seller' | 'app';

export interface ManagingApp {
  clientId: string;
  name: string;
}

export type ListingCommandType = 'delist' | 'update' | 'relist';
/** Every command type on the queue: listing commands + order commands (order relay, scope orders:manage). */
export type AppCommandType = ListingCommandType | OrderCommandType;
export type ListingCommandState = 'pending' | 'acked' | 'completed' | 'failed' | 'expired' | 'cancelled';

export interface ListingManagement {
  origin: 'linked' | 'created';
  managingApp: ManagingApp;
  platform: string | null;
  externalId: string | null;
  channel: ManagedChannel | null;
  verification: ManagedVerificationState | null;
  linkedAt: string | null;
  /** Charged ONLY on Crossly Shop sales. 0 = none. */
  crosslyShopFeeBps: number;
  openCommands: number;
  attention: { commandId: string; type: AppCommandType; state: ListingCommandState; reason: string | null } | null;
}

export interface ManagedItemSnapshot {
  title: string;
  /** Major units (dollars). */
  price: number;
  currency?: string;
  quantity: number;
  status: 'active' | 'ended' | 'sold';
  url?: string;
  images?: string[];
  description?: string;
  sku?: string;
  identifiers?: Record<string, string>;
  condition?: string;
  brand?: string;
  categoryId?: string;
}

export interface LinkListingRequest {
  platform: string;
  externalId: string;
  crosslyListingId?: string;
  /** Required when Crossly has no connection for `platform` (relayed channel). */
  snapshot?: ManagedItemSnapshot;
  sequence?: number;
}

export interface LinkListingResponse {
  outcome: 'linked' | 'already_linked';
  listingId: string;
  platformListingId: string;
  created: boolean;
  management: ListingManagement;
}

export type AppManagedErrorCode =
  | 'app_token_required'
  | 'platform_not_supported'
  | 'item_not_found'
  | 'item_not_active'
  | 'item_not_owned'
  | 'snapshot_required'
  | 'managed_by_another_app'
  | 'listing_platform_conflict'
  | 'external_id_linked_elsewhere'
  | 'listing_not_found'
  | 'listing_not_managed'
  | 'not_managing_app'
  | 'listing_managed_elsewhere'
  | 'event_invalid'
  | 'command_not_found'
  | 'command_state_conflict'
  | 'platform_unavailable'
  | 'order_not_found'
  | 'completion_invalid';

/** HTTP status each code is returned with. */
export const APP_MANAGED_ERROR_STATUS: Record<AppManagedErrorCode, number> = {
  app_token_required: 403,
  platform_not_supported: 422,
  item_not_found: 404,
  item_not_active: 422,
  item_not_owned: 403,
  snapshot_required: 422,
  managed_by_another_app: 409,
  listing_platform_conflict: 409,
  external_id_linked_elsewhere: 409,
  listing_not_found: 404,
  listing_not_managed: 404,
  not_managing_app: 403,
  listing_managed_elsewhere: 403,
  event_invalid: 422,
  command_not_found: 404,
  command_state_conflict: 409,
  platform_unavailable: 502,
  order_not_found: 404,
  completion_invalid: 422,
};

export type BulkLinkItemResult =
  | ({ ok: true; index: number } & LinkListingResponse)
  | { ok: false; index: number; platform: string; externalId: string; error: { code: AppManagedErrorCode; message: string } };

export interface BulkLinkResponse {
  data: BulkLinkItemResult[];
  meta: { linked: number; alreadyLinked: number; failed: number };
}

export type UnlinkReason = 'unlinked' | 'taken_over' | 'recloned';

export interface UnlinkResult {
  listingId: string;
  platform: string | null;
  externalId: string | null;
  unlinkedBy: UnlinkedBy;
  /** unlinked | taken_over (seller took it over) | recloned (ended and relisted under Crossly). */
  reason?: UnlinkReason;
  unlinkedAt: string;
  cancelledCommands: number;
  platformConnection: 'connected' | 'not_connected';
}

// ── Inbound events (app -> Crossly) ─────────────────────────────────────────

export type InboundEventType = 'item.updated' | 'item.ended' | 'item.sold' | 'item.relisted';

interface InboundBase {
  /** Idempotency key, unique per app. A replay returns the first result with status 'duplicate'. */
  eventId: string;
  /** Non-negative integer the app increases per listing (marketplace revision or epoch ms). */
  sequence: number;
  occurredAt?: string;
}

export interface ItemUpdatedEvent extends InboundBase {
  type: 'item.updated';
  changes: Partial<Pick<ManagedItemSnapshot, 'title' | 'price' | 'quantity' | 'url' | 'images'>>;
}
export interface ItemEndedEvent extends InboundBase {
  type: 'item.ended';
  reason?: string;
}
export interface ItemRelistedEvent extends InboundBase {
  type: 'item.relisted';
  /** eBay relist issues a NEW itemId; omit when the marketplace keeps the id. */
  newExternalId?: string;
  price?: number;
  quantity?: number;
}
export interface ItemSoldEvent extends InboundBase {
  type: 'item.sold';
  order: {
    orderId: string;
    lineId?: string;
    quantity?: number;
    salePrice: number;
    shippingCharged?: number;
    platformFee?: number;
    currency?: string;
    soldAt?: string;
    buyer?: {
      username?: string;
      name?: string;
      email?: string;
      address?: { line1?: string; line2?: string; city?: string; state?: string; postalCode?: string; country?: string };
    };
  };
}
export type InboundEvent = ItemUpdatedEvent | ItemEndedEvent | ItemRelistedEvent | ItemSoldEvent;
/** The batch form addresses the listing by marketplace identity instead of a Crossly id. */
export type KeyedInboundEvent = InboundEvent & { platform: string; externalId: string };

/** Distributes Omit over the union so `type` discrimination survives. */
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
/** An event without the bookkeeping fields; `eventId` and `sequence` are filled in for you. */
export type InboundEventDraft = DistributiveOmit<InboundEvent, 'eventId' | 'sequence'> & { eventId?: string; sequence?: number };

export type InboundEventStatus = 'applied' | 'duplicate' | 'stale' | 'rejected';

export interface InboundEventResult {
  eventId: string;
  status: InboundEventStatus;
  listingId: string | null;
  saleId?: string | null;
  error?: { code: AppManagedErrorCode; message: string };
}

/** True when Crossly had already seen this eventId (the result is the FIRST attempt's). */
export const isDuplicateResult = (r: InboundEventResult): boolean => r.status === 'duplicate';
/** True when a newer sequence was already applied; accepted and ignored, never an error. */
export const isStaleResult = (r: InboundEventResult): boolean => r.status === 'stale';
/** True when the event was processed now or earlier (applied | duplicate | stale): do not resend. */
export const isSettledResult = (r: InboundEventResult): boolean => r.status !== 'rejected';

/** A fresh idempotency key for an event. Pass your own stable id (e.g. the marketplace notification id) when you have one. */
export function newEventId(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (c?.randomUUID) return `evt_${c.randomUUID()}`;
  return `evt_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * Per-listing monotonic sequence numbers. `next(key)` returns max(last + 1,
 * Date.now()), so it is epoch-ms based, strictly increasing per key, and safe
 * across restarts as long as the clock does not go backwards. Seed `observe`
 * with a marketplace revision if you prefer that numbering.
 */
export class SequenceCounter {
  private last = new Map<string, number>();
  constructor(private now: () => number = Date.now) {}
  next(key: string): number {
    const n = Math.max((this.last.get(key) ?? -1) + 1, this.now());
    this.last.set(key, n);
    return n;
  }
  /** Record a sequence you assigned yourself (e.g. an eBay revision). */
  observe(key: string, sequence: number): void {
    if (sequence > (this.last.get(key) ?? -1)) this.last.set(key, sequence);
  }
}

// ── Commands (Crossly -> app, relayed channel) ──────────────────────────────

export interface ListingCommand {
  id: string;
  type: AppCommandType;
  state: ListingCommandState;
  listingId: string;
  platform: string;
  externalId: string;
  /** Order commands: the Crossly order and the marketplace order id. Null on listing commands. */
  orderId?: string | null;
  platformOrderId?: string | null;
  /** delist: { reason }; update: { changes }; relist: { price?, quantity? }; order commands: see order-relay.ts payloads */
  payload: Record<string, unknown>;
  reason: string | null;
  createdAt: string;
  ackedAt: string | null;
  completedAt: string | null;
  expiresAt: string;
}

/** Not acked within this window the command expires and the seller is told. */
export const COMMAND_ACK_TIMEOUT_MS = 15 * 60_000;
/** Acked but not completed within this window the command expires. */
export const COMMAND_COMPLETE_TIMEOUT_MS = 24 * 60 * 60_000;

export interface CommandFailRequest {
  reason: string;
  /** True = the app will not retry (e.g. the item no longer exists). */
  permanent?: boolean;
}
export interface CommandCompleteRequest {
  /** eBay relist issues a new itemId. */
  newExternalId?: string;
  /** refund_order: REQUIRED, the marketplace refund id + amount refunded (major units). */
  platformRefundId?: string;
  amount?: number;
  /** submit_tracking: what the marketplace now holds (defaults to the payload's). */
  trackingNumber?: string;
  carrier?: string;
  /** message_buyer: the marketplace's id for the sent message. */
  platformMessageId?: string;
}
export interface ListCommandsParams {
  /** One state, or several comma-separated (e.g. `'pending,acked'`). */
  state?: ListingCommandState | string;
  /** One type, or several comma-separated (listing or order command types). */
  type?: AppCommandType | string;
  limit?: number;
  page?: number;
}

// ── Outbound webhook events (to the MANAGING app's subscriptions only) ──────

export const APP_MANAGED_WEBHOOK_EVENTS = [
  'listing.linked',
  'listing.unlinked',
  'listing.updated',
  'listing.delist_requested',
  'listing.update_requested',
  'listing.relist_requested',
  'listing.command_expired',
  ...ORDER_RELAY_WEBHOOK_EVENTS,
] as const;
export type AppManagedWebhookEventType = (typeof APP_MANAGED_WEBHOOK_EVENTS)[number];

export interface ListingLinkedPayload {
  listingId: string;
  platform: string;
  externalId: string;
  channel: ManagedChannel;
  crosslyShopFeeBps: number;
  at: string;
}
export interface ListingUnlinkedPayload {
  listingId: string;
  platform: string | null;
  externalId: string | null;
  unlinkedBy: UnlinkedBy;
  /** Absent on older deliveries: read as 'unlinked'. */
  reason?: UnlinkReason;
  cancelledCommands: number;
  at: string;
}
export interface ListingUpdatedPayload {
  listingId: string;
  platform: string;
  externalId: string;
  changes: Record<string, unknown>;
  at: string;
}
export interface ListingCommandPayload {
  command: ListingCommand;
  at: string;
}

/** The delivery envelope narrowed by `type`; `switch (evt.type)` gives you the payload type. */
export type AppManagedWebhookEvent =
  | (Omit<WebhookEvent, 'type' | 'data'> & { type: 'listing.linked'; data: ListingLinkedPayload })
  | (Omit<WebhookEvent, 'type' | 'data'> & { type: 'listing.unlinked'; data: ListingUnlinkedPayload })
  | (Omit<WebhookEvent, 'type' | 'data'> & { type: 'listing.updated'; data: ListingUpdatedPayload })
  | (Omit<WebhookEvent, 'type' | 'data'> & {
      type:
        | 'listing.delist_requested'
        | 'listing.update_requested'
        | 'listing.relist_requested'
        | 'listing.command_expired'
        | 'order.tracking_requested'
        | 'order.cancel_requested'
        | 'order.refund_requested'
        | 'order.message_requested'
        | 'command.expired'
        | 'command.cancelled';
      data: ListingCommandPayload;
    });

export function isAppManagedWebhookEvent(e: { type: string }): e is AppManagedWebhookEvent {
  return (APP_MANAGED_WEBHOOK_EVENTS as readonly string[]).includes(e.type);
}

/**
 * Verify a delivery with the SAME scheme as every other Crossly webhook
 * (`verifyWebhook`: Crossly-Signature, HMAC-SHA256, timestamp tolerance), then
 * narrow it to an app-managed event. Throws WebhookVerificationError on a bad
 * signature; throws a TypeError if the event is not an app-managed one (route
 * other events elsewhere, or call `verifyWebhook` directly).
 */
export async function verifyAppManagedWebhook(
  rawBody: string,
  signatureHeader: string,
  secret: string,
  options?: VerifyOptions,
): Promise<AppManagedWebhookEvent> {
  const evt = await verifyWebhook(rawBody, signatureHeader, secret, options);
  if (!isAppManagedWebhookEvent(evt)) throw new TypeError(`Not an app-managed listing event: ${evt.type}`);
  return evt;
}

// ── Take over / reclone (seller token) ──────────────────────────────────────

export type TakeOverMode = 'direct' | 'full';
export interface TakeOverRequest {
  /** 'direct' (default): the app stays the manager, Crossly acts itself. 'full': also unlink (its Crossly Shop fee stops). */
  mode?: TakeOverMode;
  /** Required when the app already acknowledged a command (else 409 app_command_in_flight). */
  confirm?: boolean;
  /** A same-site path the dashboard returns to after connecting the platform. */
  returnTo?: string;
}
export interface TakeOverResult {
  listingId: string;
  platform: string;
  externalId: string;
  mode: TakeOverMode;
  outcome: 'taken_over';
  cancelledCommands: number;
  inFlightCommands: { commandId: string; type: 'delist' | 'update' | 'relist'; ackedAt: string | null }[];
  reissued: number;
  ebayModel: 'trading' | 'inventory_own' | 'inventory_foreign' | 'unknown' | null;
  ordersSwitched: number;
}
export interface OrderTakeOverResult extends TakeOverResult {
  orderId: string;
}
export interface RecloneRequest {
  /** Must be true: the seller read the consent (watchers, sales history, offers and the item number are lost). */
  consent: boolean;
  /** Required when the item has open Best Offers (they are cancelled). */
  acceptPendingOffers?: boolean;
  returnTo?: string;
}
export type RecloneState = 'ending' | 'awaiting_seller' | 'confirming_end' | 'publishing' | 'completed' | 'failed' | 'cancelled';
export interface Reclone {
  id: string;
  listingId: string;
  platform: string;
  oldExternalId: string;
  newExternalId: string | null;
  state: RecloneState;
  endMethod: 'direct' | 'relay' | 'seller';
  message: string | null;
  createdAt: string;
  updatedAt: string;
}

// ─── The resource ───────────────────────────────────────────────────────────

const enc = encodeURIComponent;

export class AppManagedResource {
  constructor(private http: HttpClient) {}

  /** Link one live marketplace listing (idempotent: relinking returns `already_linked`). Scope `listings:manage`, app token. */
  link(body: LinkListingRequest, opts: IdempotencyOpts = {}) {
    return this.http.request<LinkListingResponse>({ method: 'POST', path: '/v1/listings/link', body, idempotencyKey: opts.idempotencyKey });
  }

  /** Link up to 100 listings. Per-item failures come back in `data` (`ok: false`), not as an HTTP error. */
  linkBulk(items: LinkListingRequest[], opts: IdempotencyOpts = {}) {
    return this.http.request<BulkLinkResponse>({ method: 'POST', path: '/v1/listings/link/bulk', body: { items }, idempotencyKey: opts.idempotencyKey });
  }

  /** The managed-listing record for a listing, or `null` when it is not managed (the `{ data }` envelope is unwrapped). */
  async management(listingId: string): Promise<ListingManagement | null> {
    const res = await this.http.request<{ data: ListingManagement | null }>({ method: 'GET', path: `/v1/listings/${enc(listingId)}/management` });
    return res?.data ?? null;
  }

  /** Stop the app managing the listing (app: `listings:manage`; seller token: `listings:write`). Cancels open commands; the listing stays live. */
  unlink(listingId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<UnlinkResult>({ method: 'POST', path: `/v1/listings/${enc(listingId)}/unlink`, idempotencyKey: opts.idempotencyKey });
  }

  /** Report one marketplace event for a managed listing. `eventId` is the idempotency key; resend the SAME event after a network error. */
  sendEvent(listingId: string, event: InboundEvent) {
    return this.http.request<InboundEventResult>({ method: 'POST', path: `/v1/listings/${enc(listingId)}/events`, body: event });
  }

  /** Report up to 100 events keyed by platform + externalId. One result per event, in order. */
  sendEvents(events: KeyedInboundEvent[]) {
    return this.http.request<{ data: InboundEventResult[] }>({ method: 'POST', path: '/v1/listings/events', body: { events } });
  }

  /** Fill in `eventId` (random) and `sequence` (from the counter) for a draft event. Own ids/sequences win. */
  stamp<D extends InboundEventDraft>(draft: D, sequenceKey: string, counter: SequenceCounter): InboundEvent & D {
    const sequence = draft.sequence ?? counter.next(sequenceKey);
    if (draft.sequence !== undefined) counter.observe(sequenceKey, draft.sequence);
    return { ...draft, eventId: draft.eventId ?? newEventId(), sequence } as unknown as InboundEvent & D;
  }

  /** Open commands for this app: the poll fallback when you do not use webhooks. Envelope `{ data, pagination? }`. */
  listCommands(params: ListCommandsParams = {}) {
    return this.http.request<{ data: ListingCommand[]; pagination?: { page: number; limit: number; total?: number; totalPages?: number } }>({
      method: 'GET',
      path: '/v1/listing-commands',
      query: { ...params },
    });
  }

  /** Acknowledge a command (within 15 minutes of creation, or it expires). */
  ackCommand(commandId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<ListingCommand>({ method: 'POST', path: `/v1/listing-commands/${enc(commandId)}/ack`, idempotencyKey: opts.idempotencyKey });
  }

  /** Report a command done on the marketplace. Pass `newExternalId` when a relist produced a new item id. */
  completeCommand(commandId: string, body: CommandCompleteRequest = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<ListingCommand>({ method: 'POST', path: `/v1/listing-commands/${enc(commandId)}/complete`, body, idempotencyKey: opts.idempotencyKey });
  }

  /**
   * Report what happened to orders you reported (shipped / cancelled / refunded /
   * delivered), keyed by platform + platformOrderId, up to 100. Each completes the
   * matching open order command. Scope `orders:manage`.
   */
  sendOrderEvents(events: OrderEvent[], opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: OrderEventResult[] }>({ method: 'POST', path: '/v1/orders/events', body: { events }, idempotencyKey: opts.idempotencyKey });
  }

  /** Open ORDER commands for this app (the poll fallback for order.*_requested webhooks). */
  listOrderCommands(params: Omit<ListCommandsParams, 'type'> & { type?: OrderCommandType | string } = {}) {
    return this.listCommands({ ...params, type: params.type ?? 'submit_tracking,remove_tracking,cancel_order,refund_order,message_buyer' });
  }

  /** Complete a refund_order command: the marketplace refund id and the amount are required. */
  completeRefund(commandId: string, body: { platformRefundId: string; amount: number }, opts: IdempotencyOpts = {}) {
    return this.completeCommand(commandId, body, opts);
  }

  /** Report a command failed. `permanent: true` = you will not retry. */
  failCommand(commandId: string, body: CommandFailRequest, opts: IdempotencyOpts = {}) {
    return this.http.request<ListingCommand>({ method: 'POST', path: `/v1/listing-commands/${enc(commandId)}/fail`, body, idempotencyKey: opts.idempotencyKey });
  }

  // ── Seller token (listings:write / orders:write): take over / relist under Crossly ──

  /** Crossly acts on this app-managed marketplace item itself (needs the seller's own connection; verified by item id first). */
  takeOver(listingId: string, platform: string, body: TakeOverRequest = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<TakeOverResult>({
      method: 'POST',
      path: `/v1/listings/${enc(listingId)}/platforms/${enc(platform)}/take-over`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Take over the app-managed item behind an order. */
  takeOverOrder(orderId: string, body: TakeOverRequest = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<OrderTakeOverResult>({ method: 'POST', path: `/v1/orders/${enc(orderId)}/take-over`, body, idempotencyKey: opts.idempotencyKey });
  }

  /** End the marketplace item and relist it under Crossly (consent: true required). Returns the reclone; poll `getReclone`. */
  reclone(listingId: string, platform: string, body: RecloneRequest, opts: IdempotencyOpts = {}) {
    return this.http.request<Reclone>({
      method: 'POST',
      path: `/v1/listings/${enc(listingId)}/platforms/${enc(platform)}/reclone`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** The latest reclone of this listing on a platform, or null. */
  async getReclone(listingId: string, platform: string): Promise<Reclone | null> {
    const res = await this.http.request<{ data: Reclone | null }>({ method: 'GET', path: `/v1/listings/${enc(listingId)}/platforms/${enc(platform)}/reclone` });
    return res?.data ?? null;
  }

  /** The seller ended the old item on the marketplace themselves (only a confirmed end moves on: else 409 still_live). */
  recloneSellerEnded(listingId: string, platform: string, opts: IdempotencyOpts = {}) {
    return this.http.request<Reclone>({
      method: 'POST',
      path: `/v1/listings/${enc(listingId)}/platforms/${enc(platform)}/reclone/seller-ended`,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Cancel a reclone still waiting for the seller to end the old item. */
  cancelReclone(listingId: string, platform: string, opts: IdempotencyOpts = {}) {
    return this.http.request<Reclone>({
      method: 'POST',
      path: `/v1/listings/${enc(listingId)}/platforms/${enc(platform)}/reclone/cancel`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
