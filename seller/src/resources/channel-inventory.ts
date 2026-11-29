import type { HttpClient, JsonObject, IdempotencyOpts, StoreOpts } from './_shared.js';

export type OutOfStockAction = 'end' | 'zero' | 'delete';

export interface ChannelInventoryPolicy {
  /** Show at most this many on the account; null = no cap. */
  quantityCap: number | null;
  /** Units held back from this account. */
  quantityBuffer: number;
  /** false = Crossly never pushes a count to this account. */
  syncQuantity: boolean;
  outOfStockAction: OutOfStockAction;
}

export interface ChannelInventoryControlsPatch {
  quantityCap?: number | null;
  quantityBuffer?: number;
  syncQuantity?: boolean;
  outOfStockAction?: OutOfStockAction;
  excludedListingIds?: string[];
  excludedCategories?: string[];
  excludedSetIds?: string[];
  /** "Republish automatically when stock returns" for this account. */
  autoRepublish?: boolean;
}

/** One platform account's inventory and restock settings in one store. */
export interface Channel {
  /** The account's id (from `connections`); null for settings kept for an account that is gone. */
  accountId: string | null;
  platform: string;
  accountSlot: number;
  storefrontId: string | null;
  label: string | null;
  connected: boolean;
  policy: ChannelInventoryPolicy;
  /** What will actually run on sell-out (the requested action, or 'end' where the platform can't). */
  effectiveOutOfStockAction: OutOfStockAction;
  exclusions: { listingIds: string[]; categories: string[]; setIds: string[] };
  capabilities: { outOfStockActions: OutOfStockAction[]; nativeQuantity: boolean };
  restock: { autoRepublish: boolean; reactivatesInPlace: boolean };
  isDefault: boolean;
  /** No row of its own: the values come from the store's other accounts of this platform (or the old switch). */
  inherited?: boolean;
  updatedAt: string | null;
}

/** One platform account's order-history import window (per account, not per store). */
export interface AccountHistoryImport {
  accountId: string;
  track: 'cookie' | 'api';
  platform: string;
  accountSlot: number;
  label: string | null;
  /** null = All time (or never chosen, see `chosen`), 0 = None, N = the last N days. */
  days: number | null;
  /** false = never chosen: nothing imports until a window is set. */
  chosen: boolean;
  /** 'account' = the account's own choice; 'user_default' = the legacy account-wide value; 'unset'. */
  source: 'account' | 'user_default' | 'unset';
  setAt: string | null;
  /** The one-time backfill has not run yet; setting a window runs it. */
  backfillPending: boolean;
}

// ─── Per store + platform account settings (cap, buffer, sync, out-of-stock, exclusions, restock) ───

export class ChannelInventoryResource {
  constructor(private http: HttpClient) {}

  /** Every platform account of the store with its settings. Envelope: `{ data }`. */
  listAccounts(opts: StoreOpts = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/channel-accounts', storefrontId: opts.storefrontId });
  }

  /** One account's settings in the store. */
  getAccount(accountId: string, opts: StoreOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/channel-accounts/${encodeURIComponent(accountId)}/settings`,
      storefrontId: opts.storefrontId,
    });
  }

  /** Merge-write one account's settings in the store (omitted fields keep their value). */
  setAccount(accountId: string, body: ChannelInventoryControlsPatch, opts: StoreOpts & IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PUT',
      path: `/v1/channel-accounts/${encodeURIComponent(accountId)}/settings`,
      body,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  /** Reset one account's settings in the store to the defaults. */
  resetAccount(accountId: string, opts: StoreOpts & IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/channel-accounts/${encodeURIComponent(accountId)}/settings`,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  /** One account's order-history import window (how far back its past sales and active listings import). */
  getHistoryImport(accountId: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/channel-accounts/${encodeURIComponent(accountId)}/history-import`,
    });
  }

  /**
   * Set one account's order-history import window. `days`: null = All time, 0 = None, N = the last N days. Runs the
   * account's one-time backfill now when it has not had it yet.
   */
  setHistoryImport(accountId: string, days: number | null, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PUT',
      path: `/v1/channel-accounts/${encodeURIComponent(accountId)}/history-import`,
      body: { days },
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** @deprecated Use listAccounts (removed next release). */
  list() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/channel-inventory' });
  }

  /** @deprecated Use getAccount (removed next release). */
  get(platform: string, accountSlot = 1) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/channel-inventory/${encodeURIComponent(platform)}/${accountSlot}`,
    });
  }

  /** @deprecated Use setAccount (removed next release). */
  set(platform: string, body: ChannelInventoryControlsPatch, opts: IdempotencyOpts = {}, accountSlot = 1) {
    return this.http.request<JsonObject>({
      method: 'PUT',
      path: `/v1/channel-inventory/${encodeURIComponent(platform)}/${accountSlot}`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** @deprecated Use resetAccount (removed next release). */
  reset(platform: string, opts: IdempotencyOpts = {}, accountSlot = 1) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/channel-inventory/${encodeURIComponent(platform)}/${accountSlot}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
