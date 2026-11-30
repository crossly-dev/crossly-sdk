import type { HttpClient, JsonObject, IdempotencyOpts } from './_shared.js';

/** What a count covers. */
export type StockCountScope = 'location' | 'label' | 'all';
/** open: scanning. reviewing: checking the variance. applied / cancelled: over. */
export type StockCountStatus = 'open' | 'reviewing' | 'applied' | 'cancelled';
/** How one line compares with the books. */
export type StockCountVarianceKind = 'match' | 'over' | 'short' | 'missing' | 'uncounted' | 'unexpected';

export interface StockCountApplySummary {
  itemsAdjusted: number;
  unitsAdded: number;
  unitsRemoved: number;
  unitsMarkedLost: number;
  onlyCounted: boolean;
}

export interface StockCount {
  id: string;
  storeId: string | null;
  scope: StockCountScope;
  /** The location or label; null for `all`. */
  scopeValue: string | null;
  name: string;
  status: StockCountStatus;
  note: string | null;
  itemLines: number;
  countedLines: number;
  createdAt: string;
  updatedAt: string;
  appliedAt: string | null;
  cancelledAt: string | null;
  applySummary: StockCountApplySummary | null;
}

export interface StockCountLine {
  id: string;
  inventoryItemId: string;
  /** Set on a unit line: one identified copy. */
  unitId: string | null;
  unitLabel: string | null;
  title: string | null;
  sku: string | null;
  image: string | null;
  storageBin: string | null;
  expectedQty: number;
  countedQty: number;
  scanCount: number;
  countedAt: string | null;
  /** Scanned here, outside the scope: reported, never applied. */
  unexpected: boolean;
  note: string | null;
}

export interface StockCountApplyOptions {
  /** Mark identified units expected and never scanned as lost. Default false. */
  markMissingLost?: boolean;
  /** Leave items nobody counted alone (a partial count). Default false. */
  onlyCounted?: boolean;
  /** Push the new quantities to the marketplaces. Default true. */
  syncMarketplaces?: boolean;
}

// ─── Stock counts (cycle count / stock-take) ────────────────────────────────
//
// A count snapshots what the books expect in one location, one label or the whole store; scans in the dashboard or
// the seller app count what is really there. Applying moves each item by counted minus expected (a delta, so a sale
// since the count opened is never undone) and pushes the new quantities to the marketplaces.

export class StockCountsResource {
  constructor(private http: HttpClient) {}

  /** The store's counts, newest first. Envelope: `{ data }`. */
  list(opts: { status?: StockCountStatus; limit?: number } = {}) {
    const query: Record<string, string> = {};
    if (opts.status) query.status = opts.status;
    if (opts.limit !== undefined) query.limit = String(opts.limit);
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/inventory/stock-counts',
      query: Object.keys(query).length > 0 ? query : undefined,
    });
  }

  /** One count with its lines. Envelope: `{ data: { count, lines } }`. */
  get(countId: string) {
    return this.http.request<JsonObject>({ method: 'GET', path: `/v1/inventory/stock-counts/${encodeURIComponent(countId)}` });
  }

  /** What the count found against the books: rows worst first, missing units, totals. */
  variance(countId: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/inventory/stock-counts/${encodeURIComponent(countId)}/variance`,
    });
  }

  /** Apply the count as a recount. 409 `stock_count_closed` when it was already applied or cancelled. */
  apply(countId: string, body: StockCountApplyOptions = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/inventory/stock-counts/${encodeURIComponent(countId)}/apply`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
