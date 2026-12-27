import type { HttpClient, IdempotencyOpts, StoreOpts } from './_shared.js';

// ─── QuickBooks Online (Settings › Integrations › QuickBooks) ──────────────
//
// Crossly posts the store's marketplace sales into a QuickBooks Online company: by default one Sales Receipt per
// marketplace per day (plus an Expense for the fees and labels, Refund Receipts and fee-refund Deposits, and an
// optional COGS Journal Entry), against a clearing account the payouts are matched against. One company per store:
// every call takes `storefrontId` (X-Storefront-Id), omitted = the default store. Connecting is a browser step: open
// the `connectUrl()` URL; then review the mapping (`updateSettings`), then `start()`.

export type QuickBooksSyncMode = 'summary' | 'per_order';
export type QuickBooksClearingMode = 'single' | 'per_marketplace';
export type QuickBooksAccountRole =
  'sales' | 'shippingIncome' | 'fees' | 'shippingExpense' | 'clearing' | 'cogs' | 'inventoryAsset';
export type QuickBooksDocKind = 'sales_receipt' | 'expense' | 'refund_receipt' | 'fee_refund' | 'journal_entry';
export type QuickBooksDocStatus = 'pending' | 'posted' | 'failed' | 'deleted_in_qbo';

export interface QuickBooksSettings {
  mode: QuickBooksSyncMode;
  /** YYYY-MM-DD: sales before it are never posted. */
  startDate: string;
  /** IANA zone the daily summaries are cut in. */
  timezone: string;
  clearing: QuickBooksClearingMode;
  postCogs: boolean;
  accounts: Partial<Record<QuickBooksAccountRole, { id: string; name: string } | null>>;
  /** Companies outside the US: the tax code every line carries. */
  taxCodeId: string | null;
  /** Posting is paused: nothing is posted until it is resumed. The connection and the history stay. */
  paused: boolean;
  /** Marketplaces (platform ids, e.g. "ebay") whose sales are never posted. */
  excludedMarketplaces: string[];
  // What is posted besides the sales themselves (all true by default). Each applies to documents posted from then on:
  // a document already in QuickBooks keeps the choices it was posted with.
  /** Marketplace fees (the Expense's fee line). */
  postFees: boolean;
  /** Shipping labels (the Expense's label line). */
  postLabels: boolean;
  /** Refund Receipts for refunds and cancellations. */
  postRefunds: boolean;
  /**
   * The Deposit for the fee a marketplace gives back on a refund (Crossly's figure from the share
   * refunded: marketplaces do not report it). Nothing to post while `postRefunds` is false.
   */
  postFeeCredits: boolean;
}

export interface QuickBooksSettingsPatch {
  mode?: QuickBooksSyncMode;
  startDate?: string;
  timezone?: string;
  clearing?: QuickBooksClearingMode;
  postCogs?: boolean;
  /** Role → QuickBooks account id (null clears it). */
  accounts?: Partial<Record<QuickBooksAccountRole, string | null>>;
  taxCodeId?: string | null;
  /** true pauses posting, false resumes it (the skipped days are posted then). */
  paused?: boolean;
  /** Platform ids whose sales are never posted: the full list each time ([] posts every marketplace). */
  excludedMarketplaces?: string[];
  /** false stops posting marketplace fees (documents posted from then on). */
  postFees?: boolean;
  /** false stops posting shipping labels. */
  postLabels?: boolean;
  /** false stops posting Refund Receipts for refunds and cancellations. */
  postRefunds?: boolean;
  /** false stops posting the fee a marketplace gives back on a refund. */
  postFeeCredits?: boolean;
}

export interface QuickBooksStatus {
  /** False when this Crossly has no Intuit app configured. */
  configured: boolean;
  environment: 'sandbox' | 'production';
  status: 'not_connected' | 'setup' | 'active' | 'revoked';
  storefrontId: string | null;
  company: {
    realmId: string;
    name: string | null;
    country: string | null;
    homeCurrency: string | null;
    multiCurrency: boolean;
  } | null;
  settings: QuickBooksSettings | null;
  connectedAt: string | null;
  refreshExpiresAt: string | null;
  lastSyncAt: string | null;
  lastSyncCounts: { posted: number; updated: number; failed: number; salesAssigned: number } | null;
  lastError: string | null;
  lastErrorAt: string | null;
  failedCount: number;
  outOfSyncCount: number;
}

export interface QuickBooksSyncDoc {
  id: string;
  kind: QuickBooksDocKind;
  marketplace: string | null;
  currency: string;
  /** YYYY-MM-DD */
  txnDate: string;
  status: QuickBooksDocStatus;
  total: number;
  saleCount: number;
  docNumber: string | null;
  qboId: string | null;
  qboUrl: string | null;
  error: string | null;
  attempts: number;
  postedAt: string | null;
  updatedAt: string;
}

export interface QuickBooksAccountOption {
  id: string;
  name: string;
  fullName: string;
  accountType: string;
  accountSubType: string | null;
  currency: string | null;
}

export interface QuickBooksDocsParams {
  status?: QuickBooksDocStatus;
  /** 1-100, default 25. */
  limit?: number;
  cursor?: string;
}

export class QuickBooksResource {
  constructor(private http: HttpClient) {}

  /** Status: company, settings, last sync, failed and out-of-sync documents, the last error. */
  status(opts: StoreOpts = {}) {
    return this.http.request<{ data: QuickBooksStatus }>({
      method: 'GET',
      path: '/v1/integrations/quickbooks',
      storefrontId: opts.storefrontId,
    });
  }

  /** Intuit's consent URL to open in a browser. */
  connectUrl(opts: StoreOpts = {}) {
    return this.http.request<{ data: { url: string } }>({
      method: 'POST',
      path: '/v1/integrations/quickbooks/connect-url',
      storefrontId: opts.storefrontId,
    });
  }

  /** The company's active accounts, for the mapping. */
  accounts(opts: StoreOpts = {}) {
    return this.http.request<{ data: QuickBooksAccountOption[] }>({
      method: 'GET',
      path: '/v1/integrations/quickbooks/accounts',
      storefrontId: opts.storefrontId,
    });
  }

  /** The company's tax codes (companies outside the US). */
  taxCodes(opts: StoreOpts = {}) {
    return this.http.request<{ data: { id: string; name: string }[] }>({
      method: 'GET',
      path: '/v1/integrations/quickbooks/tax-codes',
      storefrontId: opts.storefrontId,
    });
  }

  /**
   * Change the mode, start date, time zone, clearing, COGS, the account mapping or the tax code, pause or resume
   * posting (`paused`), choose the marketplaces that are not posted (`excludedMarketplaces`), or choose what posts
   * with the sales (`postFees`, `postLabels`, `postRefunds`, `postFeeCredits`).
   */
  updateSettings(patch: QuickBooksSettingsPatch, opts: StoreOpts = {}) {
    return this.http.request<{ data: QuickBooksStatus }>({
      method: 'PATCH',
      path: '/v1/integrations/quickbooks/settings',
      body: patch,
      storefrontId: opts.storefrontId,
    });
  }

  /** Create the default accounts and items the company is missing and map them. */
  createDefaultAccounts(opts: IdempotencyOpts & StoreOpts = {}) {
    return this.http.request<{ data: QuickBooksStatus }>({
      method: 'POST',
      path: '/v1/integrations/quickbooks/accounts/defaults',
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  /** Start syncing: posts every sale since the start date, then keeps posting daily. */
  start(opts: IdempotencyOpts & StoreOpts = {}) {
    return this.http.request<{ data: QuickBooksStatus }>({
      method: 'POST',
      path: '/v1/integrations/quickbooks/start',
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  /** Sync now: queue a sync. */
  syncNow(opts: IdempotencyOpts & StoreOpts = {}) {
    return this.http.request<{ data: { queued: true } }>({
      method: 'POST',
      path: '/v1/integrations/quickbooks/sync',
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  /** Sync history, newest first. `meta.nextCursor` pages on. */
  docs(params: QuickBooksDocsParams = {}, opts: StoreOpts = {}) {
    return this.http.request<{ data: QuickBooksSyncDoc[]; meta?: { nextCursor: string | null } }>({
      method: 'GET',
      path: '/v1/integrations/quickbooks/docs',
      query: { ...params },
      storefrontId: opts.storefrontId,
    });
  }

  /** Post a failed document, or one deleted in QuickBooks, again. */
  repostDoc(id: string, opts: IdempotencyOpts & StoreOpts = {}) {
    return this.http.request<{ data: QuickBooksSyncDoc }>({
      method: 'POST',
      path: `/v1/integrations/quickbooks/docs/${encodeURIComponent(id)}/repost`,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  /** Disconnect: Crossly revokes and forgets its tokens and stops posting. Posted documents stay in QuickBooks. */
  disconnect(opts: StoreOpts = {}) {
    return this.http.request<{ data: { disconnected: boolean } }>({
      method: 'DELETE',
      path: '/v1/integrations/quickbooks',
      storefrontId: opts.storefrontId,
    });
  }
}
