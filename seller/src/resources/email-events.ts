import type { HttpClient, IdempotencyOpts, JsonObject, StoreOpts } from './_shared.js';

/**
 * Email events — the seller's answer to something an email detected that was not certain enough to act on
 * automatically ("Possible sale on Grailed: <title>, $15"): the cards waiting for a confirm or a dismiss. Listing needs `activity:read`; confirm / dismiss need `orders:write`.
 *
 * Also one email of a mailbox's inbox (`get`, `preview`) and `reprocess` (spec CN6; the inbox list is
 * `emailConnections.emails`), and `push`: send one email's raw source through the same pipeline as a forwarded one.
 */
export class EmailEventsResource {
  constructor(private http: HttpClient) {}

  /**
   * Which Crossly order, listing and offer thread one marketplace email is about, by its Message-ID header (with or
   * without <>). Pass `from` (the From header) so `platform` is named even when Crossly has not read the email.
   */
  lookup(query: { messageId: string; from?: string }) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/email-events/lookup',
      query: { messageId: query.messageId, ...(query.from ? { from: query.from } : {}) },
    });
  }

  /** The cards waiting on the seller (status `needs_review`), newest first. Each lists the listings it could be about. */
  list() {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/email-events',
      query: { status: 'needs_review' },
    });
  }

  /**
   * Confirm one: re-runs the event as certain (a possible sale records the sale and delists the item elsewhere).
   * When several listings could be meant, pass `platformListingDbId` to choose.
   */
  confirm(id: string, body: { platformListingDbId?: string } = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/email-events/${encodeURIComponent(id)}/confirm`,
      body,
    });
  }

  /** Dismiss one ("not a sale"): closes the card without acting. */
  dismiss(id: string) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/email-events/${encodeURIComponent(id)}/dismiss`,
      body: {},
    });
  }

  /** One marketplace email Crossly read: its outcome, the fields read, the mailbox. */
  get(id: string, opts?: StoreOpts) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/email-events/${encodeURIComponent(id)}`,
      storefrontId: opts?.storefrontId,
    });
  }

  /** Its sanitized preview (text only, addresses hidden). 409 once the 30-day copy is gone. */
  preview(id: string, opts?: StoreOpts) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/email-events/${encodeURIComponent(id)}/preview`,
      storefrontId: opts?.storefrontId,
    });
  }

  /** Run it again with today's templates. 409 for an email that already changed something. */
  reprocess(id: string, opts?: StoreOpts & IdempotencyOpts) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/email-events/${encodeURIComponent(id)}/reprocess`,
      body: {},
      idempotencyKey: opts?.idempotencyKey,
      storefrontId: opts?.storefrontId,
    });
  }

  /**
   * Send one marketplace email to Crossly: its raw RFC822 source (base64 or base64url, up to 12 MB). Idempotent on its
   * Message-ID. Answers `{ data: { status, duplicate, ledgerId, messageId, lookup } }`.
   */
  push(body: { raw: string }, opts?: StoreOpts & IdempotencyOpts) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/email-events/push',
      body,
      idempotencyKey: opts?.idempotencyKey,
      storefrontId: opts?.storefrontId,
    });
  }
}
