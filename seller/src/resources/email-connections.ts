import type { HttpClient, IdempotencyOpts, JsonObject, StoreOpts } from './_shared.js';
import type {
  CreateConnectionEmailImapRequest,
  CreateConnectionEmailImapTestRequest,
  UpdateConnectionEmailImapRequest,
} from '../generated/api-types.js';

/** The marketplaces a mailbox can be read for (`null` = every one). */
export type EmailWatchPlatform =
  | 'ebay'
  | 'poshmark'
  | 'mercari'
  | 'depop'
  | 'grailed'
  | 'vinted'
  | 'etsy'
  | 'facebook'
  | 'whatnot'
  | 'offerup'
  | 'vestiaire'
  | 'stockx'
  | 'reverb'
  | 'tcgplayer'
  | 'bonanza'
  | 'shopify';

export type ImapCredentialsInput = CreateConnectionEmailImapTestRequest;

export type ImapMailboxInput = CreateConnectionEmailImapRequest;

export type EmailConnectionPatch = UpdateConnectionEmailImapRequest;

export interface EmailInboxQuery {
  q?: string;
  platform?: string;
  type?: 'sale' | 'offer' | 'shipped' | 'delist' | 'label' | 'message' | 'cancel' | 'payout' | 'notice';
  match?: 'matched' | 'unmatched';
  /** YYYY-MM-DD, inclusive. */
  from?: string;
  to?: string;
  cursor?: string;
  limit?: number;
}

/**
 * Email connections: the mailboxes Crossly reads marketplace email from (sales, offers, shipping, delists, labels).
 * Per store (`storefrontId`). Reads need `accounts:read`, changes `accounts:write`. Gmail and Outlook connect in the
 * browser (OAuth) from Settings › Platforms › Email; IMAP mailboxes can be added here. One email's detail, preview
 * and re-process are on `emailEvents`.
 */
export class EmailConnectionsResource {
  constructor(private http: HttpClient) {}

  list(opts?: StoreOpts) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/connections/email', storefrontId: opts?.storefrontId });
  }

  /** One mailbox: health, last scan, the marketplaces it watches, 7-day counts. */
  get(id: string, opts?: StoreOpts) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/connections/email/${encodeURIComponent(id)}`,
      storefrontId: opts?.storefrontId,
    });
  }

  /** Its inbox: the marketplace emails picked up and what Crossly did with each. Page with `meta.next_cursor`. */
  emails(id: string, query: EmailInboxQuery = {}, opts?: StoreOpts) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/connections/email/${encodeURIComponent(id)}/emails`,
      query: { ...query },
      storefrontId: opts?.storefrontId,
    });
  }

  /** Check IMAP credentials without saving them; a failure is a 400 with a plain reason. */
  testImap(body: ImapCredentialsInput, opts?: StoreOpts & IdempotencyOpts) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/connections/email/imap/test',
      body,
      idempotencyKey: opts?.idempotencyKey,
      storefrontId: opts?.storefrontId,
    });
  }

  /** Add an IMAP mailbox (the sign-in is verified first). */
  createImap(body: ImapMailboxInput, opts?: StoreOpts & IdempotencyOpts) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/connections/email/imap',
      body,
      idempotencyKey: opts?.idempotencyKey,
      storefrontId: opts?.storefrontId,
    });
  }

  /** Label, watched marketplaces, pause / resume, IMAP server and password. */
  update(id: string, body: EmailConnectionPatch, opts?: StoreOpts & IdempotencyOpts) {
    return this.http.request<JsonObject>({
      method: 'PATCH',
      path: `/v1/connections/email/${encodeURIComponent(id)}`,
      body,
      idempotencyKey: opts?.idempotencyKey,
      storefrontId: opts?.storefrontId,
    });
  }

  pause(id: string, opts?: StoreOpts & IdempotencyOpts) {
    return this.update(id, { isActive: false }, opts);
  }

  resume(id: string, opts?: StoreOpts & IdempotencyOpts) {
    return this.update(id, { isActive: true }, opts);
  }

  /** Check now: sign in live (any provider) and scan straight away when that works. `data.ok` false has a reason. */
  check(id: string, opts?: StoreOpts & IdempotencyOpts) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/connections/email/${encodeURIComponent(id)}/check`,
      idempotencyKey: opts?.idempotencyKey,
      storefrontId: opts?.storefrontId,
    });
  }

  disconnect(id: string, opts?: StoreOpts & IdempotencyOpts) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/connections/email/${encodeURIComponent(id)}`,
      idempotencyKey: opts?.idempotencyKey,
      storefrontId: opts?.storefrontId,
    });
  }
}
