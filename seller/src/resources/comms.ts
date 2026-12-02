import type {
  ListWebhookDeliveriesResponse,
  ListWebhookEventsItem,
  ListWebhookEventsResponse,
  ListWebhookTypesResponse,
  UpdateWebhookResponse,
} from '../generated/api-types.js';
import type { HttpClient, IdempotencyOpts, JsonObject, PaginationParams, Platform, StoreOpts } from './_shared.js';

export class InboxResource {
  constructor(private http: HttpClient) {}

  /**
   * `filter` narrows to exactly the rows `counts()` counts under the same name. `assignee`: `me` (you), `none`
   * (unassigned) or a user id from `assignees()`. `snoozed: true` lists only snoozed threads; otherwise snoozed
   * threads are left out until they wake. Rows carry `assigneeUserId`, `snoozedUntil` and `firstUnansweredAt`.
   */
  list(
    params: PaginationParams & {
      platform?: Platform;
      unread?: boolean;
      filter?: 'unread' | 'needs_reply';
      assignee?: 'me' | 'none' | (string & {});
      snoozed?: boolean;
    } = {},
  ) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/inbox', query: params });
  }
  get(id: string) {
    return this.http.request<JsonObject>({ method: 'GET', path: `/v1/inbox/${encodeURIComponent(id)}` });
  }
  /**
   * Send a reply in the conversation. The wire field is `body` (1-8000 chars). `message` is the old SDK spelling and
   * is still accepted (deprecated); `body` wins when both are set.
   */
  reply(
    id: string,
    input: { body: string } | { /** @deprecated use `body` */ message: string },
    opts: IdempotencyOpts = {},
  ) {
    const text =
      'body' in input && typeof input.body === 'string' ? input.body : (input as { message: string }).message;
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/inbox/${encodeURIComponent(id)}/reply`,
      body: { body: text },
      idempotencyKey: opts.idempotencyKey,
    });
  }
  offer(
    id: string,
    body: { action: 'accept' | 'counter' | 'decline'; counterAmount?: number; note?: string },
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/inbox/${encodeURIComponent(id)}/offer`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /**
   * Make the buyer an offer inside the conversation (seller → buyer). Only where
   * the conversation's `canSendOffer` is true (Grailed today). `amount` must be
   * above 0 and below the listing price (`itemPrice` on `get(id)`). `note` is
   * optional text sent with it (the marketplace posts it as its own message).
   */
  sendOffer(id: string, body: { amount: number; note?: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/inbox/${encodeURIComponent(id)}/send-offer`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  // ─── Inbox sub-routes ──────────────────────────────────────────────────
  unreadCount() {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/inbox/conversations/unread-count',
    });
  }
  /** Inbox badges: `unread` and `needsReply`, each `{ conversations, offers, total }`, plus `openOffers` and
   *  `triage: { mineNeedsReply, mine, snoozed }`. */
  counts() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/inbox/counts' });
  }
  conversationMessages(conversationId: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/inbox/conversations/${encodeURIComponent(conversationId)}/messages`,
    });
  }
  /**
   * Mark read, change status, assign (`assigneeUserId`: the owner or an active teammate, null = unassign) or snooze
   * (`snoozedUntil`: ISO time at most 90 days ahead, null = bring it back now).
   */
  updateConversation(conversationId: string, body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PATCH',
      path: `/v1/inbox/conversations/${encodeURIComponent(conversationId)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Assign one conversation (null = unassign). Same as `updateConversation(id, { assigneeUserId })`. */
  assign(conversationId: string, assigneeUserId: string | null, opts: IdempotencyOpts = {}) {
    return this.updateConversation(conversationId, { assigneeUserId }, opts);
  }
  /** Snooze one conversation until `until` (ISO 8601), or bring it back now with null. A new buyer message wakes it. */
  snooze(conversationId: string, until: string | null, opts: IdempotencyOpts = {}) {
    return this.updateConversation(conversationId, { snoozedUntil: until }, opts);
  }
  /** Who a conversation can be assigned to: `{ assignees: [{ userId, displayName, email, avatarUrl, isOwner }], me }`. */
  assignees() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/inbox/assignees' });
  }
  /** The needs-reply SLA thresholds (`warnHours`, `breachHours`) and the auto-assign rules. */
  settings() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/inbox/settings' });
  }
  /** Save inbox settings; fields left out keep their value. Each rule names a platform and/or a label. */
  updateSettings(
    body: {
      slaWarnHours?: number;
      slaBreachHours?: number;
      autoAssignRules?: Array<{ id?: string; platform?: string | null; label?: string | null; assigneeUserId: string }>;
    },
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<JsonObject>({
      method: 'PUT',
      path: '/v1/inbox/settings',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  offerAction(conversationId: string, body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/inbox/conversations/${encodeURIComponent(conversationId)}/offer-action`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * Report the conversation's buyer (or one of their messages, `messageId`) to Crossly's trust team. Any platform's
   * thread can be reported; nothing is sent to the buyer. Returns `{ ok: true }`.
   */
  reportConversation(
    conversationId: string,
    body: {
      reason: 'spam' | 'scam_or_fraud' | 'harassment' | 'off_platform_payment' | 'offensive' | 'other';
      details?: string;
      messageId?: string;
    },
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<{ ok: boolean }>({
      method: 'POST',
      path: `/v1/inbox/conversations/${encodeURIComponent(conversationId)}/report`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * Hide the conversation and, on a Crossly thread, block its buyer from messaging or buying from you again.
   * `blocked: false` = a marketplace thread: hidden, but only the marketplace can block its own member.
   */
  blockConversationBuyer(conversationId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<{ blocked: boolean; hidden: boolean }>({
      method: 'POST',
      path: `/v1/inbox/conversations/${encodeURIComponent(conversationId)}/block`,
      body: {},
      idempotencyKey: opts.idempotencyKey,
    });
  }
  cannedResponsesList() {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/inbox/canned-responses',
    });
  }
  cannedResponsesCreate(body: { name: string; body: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/inbox/canned-responses',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  cannedResponsesUpdate(id: string, body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PUT',
      path: `/v1/inbox/canned-responses/${encodeURIComponent(id)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * Reorder canned responses: EVERY id, in the new order (first = top of the
   * picker). Unknown, missing or repeated ids are refused and nothing changes.
   */
  cannedResponsesReorder(ids: string[], opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PUT',
      path: '/v1/inbox/canned-responses/order',
      body: { ids },
      idempotencyKey: opts.idempotencyKey,
    });
  }
  cannedResponsesDelete(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/inbox/canned-responses/${encodeURIComponent(id)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  aiSuggest(body: { conversationId: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/inbox/ai-suggest',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  triageMessage(messageId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/inbox/messages/${encodeURIComponent(messageId)}/triage`,
      body: {},
      idempotencyKey: opts.idempotencyKey,
    });
  }

  // ─── Bulk conversation actions ──────────────────────────────────────────
  /** Body: `{ conversationIds: string[], action }`.
   *  `delete` soft-hides — a new buyer message un-hides the thread automatically.
   *  `assign` needs `assigneeUserId`, `snooze` needs `snoozedUntil` (ISO); `unassign` / `unsnooze` clear them. */
  bulkAction(
    body: {
      conversationIds: string[];
      action: 'mark_read' | 'mark_unread' | 'delete' | 'assign' | 'unassign' | 'snooze' | 'unsnooze';
      assigneeUserId?: string;
      snoozedUntil?: string;
    },
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/inbox/conversations/bulk',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Body: `{ conversationIds: string[], mode: 'draft'|'send' }`. `draft` writes
   *  a suggested reply into each thread; `send` also sends it immediately. */
  bulkAiRespond(body: { conversationIds: string[]; mode: 'draft' | 'send' }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/inbox/conversations/bulk-ai-respond',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}

// ─── Analytics ──────────────────────────────────────────────────────────────

/**
 * @deprecated One release only: notification destinations are webhook TYPES now. Use `webhooks.create({ kind:
 * 'slack' | 'discord' | 'teams' | 'telegram' | ..., eventDelivery: false })` and `webhooks.types()`.
 */
export class NotificationsResource {
  constructor(private http: HttpClient) {}

  list() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/notification-integrations' });
  }
  /** Body: `{ provider: 'slack'|'discord'|'webhook', name, config, enabled? }`. */
  create(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/notification-integrations',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  update(id: string, body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PATCH',
      path: `/v1/notification-integrations/${encodeURIComponent(id)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  delete(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/notification-integrations/${encodeURIComponent(id)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Fire a canned test message to a notification destination. */
  test(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/notification-integrations/${encodeURIComponent(id)}/test`,
      body: {},
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * Decide a notification button from its signed token (an offer accept / decline, a price apply / skip, a label buy,
   * a workflow approval). Single use and your own account only; an expired token is 410, a decided one 409.
   */
  act(token: string) {
    return this.http.request<{ ok: true; message: string; kind: string }>({
      method: 'POST',
      path: '/v1/notify/actions',
      body: { token },
    });
  }
}

// ─── Crossly Network (reciprocal engagement pool) ───────────────────────────

export type WebhookKind =
  'json' | 'slack' | 'discord' | 'teams' | 'telegram' | 'google_chat' | 'mattermost' | 'basecamp' | 'zapier';

/** One subscribable webhook event (GET /v1/webhooks/events). `id` is typed from the spec by the SDK generator. */
export type WebhookEventInfo = ListWebhookEventsItem;

export interface WebhookCreateBody {
  kind?: WebhookKind;
  url?: string;
  /** Telegram only. */
  botToken?: string;
  /** Telegram only: the chat or channel id (e.g. -1001234567890 or @mychannel). */
  chatId?: string;
  /** Mattermost only: an optional channel override. */
  channel?: string;
  /** json only: extra request headers. */
  headers?: Record<string, string>;
  name?: string;
  description?: string;
  events?: string[];
  eventDelivery?: boolean;
}

export class WebhooksResource {
  constructor(private http: HttpClient) {}

  /** Optional: `q` (url, name, label or app), `status` (healthy|failing|disabled), `event`, `kind`, `failing`, `page`, `pageSize`. */
  list(
    params: {
      q?: string;
      status?: 'healthy' | 'failing' | 'disabled';
      event?: string;
      kind?: WebhookKind;
      failing?: boolean;
      page?: number;
      pageSize?: number;
    } = {},
    opts: StoreOpts = {},
  ) {
    const { failing, ...rest } = params;
    // Endpoints are per store: `opts.storefrontId` names it (else the client's store, else the default store).
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/webhooks',
      query: { ...rest, ...(failing === undefined ? {} : { failing: String(failing) }) },
      storefrontId: opts.storefrontId,
    });
  }
  /** The webhook types and the fields each one takes (json, slack, discord, teams, telegram, google_chat, mattermost, basecamp, zapier). */
  types() {
    return this.http.request<ListWebhookTypesResponse>({ method: 'GET', path: '/v1/webhooks/types' });
  }
  /**
   * Every event a webhook can subscribe to (the one event catalog): id, group, label, description, and `trigger`
   * (a workflow can start on it too). The names to pass in `events` when you register or edit a webhook.
   */
  events() {
    return this.http.request<ListWebhookEventsResponse>({ method: 'GET', path: '/v1/webhooks/events' });
  }
  /**
   * Register a webhook of any type. `kind` defaults to `json` (signed; the response's `secret` is shown once).
   * Telegram takes `botToken` + `chatId` instead of a url. `eventDelivery: false` = automation only: a target for
   * notify.* workflow steps that hears no events.
   */
  create(body: WebhookCreateBody, opts: StoreOpts & IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/webhooks',
      body: body as unknown as JsonObject,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }
  /** Edit a webhook: name, events, enabled, eventDelivery, destination fields. Its type never changes. */
  update(
    id: string,
    body: Partial<Omit<WebhookCreateBody, 'kind'>> & { enabled?: boolean },
    opts: StoreOpts & IdempotencyOpts = {},
  ) {
    return this.http.request<UpdateWebhookResponse>({
      method: 'PATCH',
      path: `/v1/webhooks/${encodeURIComponent(id)}`,
      body: body as unknown as JsonObject,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }
  delete(id: string, opts: StoreOpts & IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/webhooks/${encodeURIComponent(id)}`,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }
  /**
   * Fire a test to one webhook: `test.ping` (json/zapier) or a test message (chat types), or with `event` a
   * sample of that event (for example `order.created`), its payload marked `test: true`.
   */
  test(id: string, opts: StoreOpts & IdempotencyOpts & { event?: string } = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/webhooks/${encodeURIComponent(id)}/test`,
      body: opts.event ? { event: opts.event } : {},
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }
  /** Deliveries to one webhook, newest first, kept 30 days: event, status (pending/succeeded/failed), attempts, last error, payload. */
  deliveries(
    id: string,
    params: { status?: 'pending' | 'succeeded' | 'failed'; limit?: number } = {},
    opts: StoreOpts = {},
  ) {
    return this.http.request<ListWebhookDeliveriesResponse>({
      method: 'GET',
      path: `/v1/webhooks/${encodeURIComponent(id)}/deliveries`,
      query: params,
      storefrontId: opts.storefrontId,
    });
  }
  /** Re-send one past delivery: a new delivery id, the same event id and payload (dedupe on the event id). */
  redeliver(id: string, deliveryId: string, opts: StoreOpts & IdempotencyOpts = {}) {
    return this.http.request<{ ok: true; deliveryId: string; eventId: string }>({
      method: 'POST',
      path: `/v1/webhooks/${encodeURIComponent(id)}/deliveries/${encodeURIComponent(deliveryId)}/redeliver`,
      body: {},
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }
  /**
   * One delivery: event, status, attempts, the request sent (`request.body`, non-secret `request.headers`) and the
   * receiver's answer (`response.statusCode`, `response.body` cut to 2,000 characters, `response.durationMs`).
   */
  delivery(id: string, deliveryId: string, opts: StoreOpts = {}) {
    return this.http.request<WebhookDeliveryDetail>({
      method: 'GET',
      path: `/v1/webhooks/${encodeURIComponent(id)}/deliveries/${encodeURIComponent(deliveryId)}`,
      storefrontId: opts.storefrontId,
    });
  }
  /**
   * Rotate a signed (json) webhook's signing secret. The new `secret` is returned once; until `previousValidUntil`
   * (24 h) every delivery's Crossly-Signature carries a v1 for the old secret and one for the new, so swap it on
   * your receiver at leisure. `verifyWebhook` accepts either.
   */
  rotateSecret(id: string, opts: StoreOpts & IdempotencyOpts = {}) {
    return this.http.request<{ secret: string; rotatedAt: string; previousValidUntil: string }>({
      method: 'POST',
      path: `/v1/webhooks/${encodeURIComponent(id)}/rotate-secret`,
      body: {},
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }
}

/** GET /v1/webhooks/:id/deliveries/:deliveryId. */
export interface WebhookDeliveryDetail {
  id: string;
  webhookId: string;
  eventName: string;
  eventId: string;
  status: 'pending' | 'succeeded' | 'failed';
  attempts: number;
  lastStatusCode: number | null;
  lastError: string | null;
  redeliveryOf: string | null;
  createdAt: string;
  lastAttemptAt: string | null;
  deliveredAt: string | null;
  durationMs: number | null;
  payload: JsonObject;
  request: { body: string; truncated: boolean; headers: Record<string, string> };
  response: { statusCode: number | null; body: string | null; durationMs: number | null };
}

// ─── Templates ──────────────────────────────────────────────────────────────

export class NetworkResource {
  constructor(private http: HttpClient) {}

  /** The seller's pool membership row (null if not joined). */
  getPool() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/network/pool' });
  }
  joinPool(opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/network/pool',
      body: {},
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Update per-action toggles. Body: `{ shareEnabled?, followEnabled?, likeEnabled?, platforms? }`. */
  updatePool(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PATCH',
      path: '/v1/network/pool',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  leavePool(opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: '/v1/network/pool',
      idempotencyKey: opts.idempotencyKey,
    });
  }
  log(params: { limit?: number } = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/network/pool/log',
      query: params,
    });
  }
  size() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/network/pool/size' });
  }
}

// ─── Taxonomy (per-platform category walks + required-field discovery) ─────
