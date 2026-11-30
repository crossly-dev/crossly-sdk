import type { HttpClient, JsonObject, IdempotencyOpts } from './_shared.js';

/** Why stock moved. `sold`, `reserved` and `released` are recorded by sales and holds, never sent by hand. */
export type StockAdjustmentReason =
  | 'received'
  | 'recount'
  | 'damaged'
  | 'lost'
  | 'found'
  | 'written_off'
  | 'returned'
  | 'sold'
  | 'reserved'
  | 'released'
  | 'transfer'
  | 'correction';

/** The reasons an adjustment may be sent with. */
export type ManualStockAdjustmentReason = Exclude<StockAdjustmentReason, 'sold' | 'reserved' | 'released'>;

export interface StockAdjustmentInput {
  /** A signed change to available stock. Send this or `setTo`. */
  delta?: number;
  /** The available count to end at. */
  setTo?: number;
  reason: ManualStockAdjustmentReason;
  note?: string | null;
  /** Identified units to mark written off (damaged, lost, written_off). With no delta, one unit removed per id. */
  unitIds?: string[];
  /** Push the new count to the marketplaces. Default true. */
  syncMarketplaces?: boolean;
}

/** One ledger row. */
export interface StockAdjustment {
  id: string;
  inventoryItemId: string | null;
  itemTitle: string | null;
  sku: string | null;
  image: string | null;
  type: string;
  /** Null when the move predates reasons and none can be derived. */
  reason: StockAdjustmentReason | null;
  note: string | null;
  delta: number | null;
  quantityBefore: number | null;
  quantityAfter: number | null;
  platform: string | null;
  actorUserId: string | null;
  /** Lost / written-off stock at cost, in cents: what Books posts as an inventory write-off. */
  writeOffCents: number | null;
  unitIds: string[];
  createdAt: string;
}

export interface StockAdjustmentListOptions {
  reason?: StockAdjustmentReason;
  /** UTC day, inclusive (YYYY-MM-DD). */
  from?: string;
  /** UTC day, inclusive (YYYY-MM-DD). */
  to?: string;
  itemId?: string;
  /** 1-200, default 50. */
  limit?: number;
  /** The previous page's `meta.nextBefore`. */
  before?: string;
}

// ─── Stock adjustments ──────────────────────────────────────────────────────
//
// Adjust an item's available stock with a reason (received, damaged, lost, recount…) and read the ledger of every
// stock move. Lost and written-off stock posts its cost to Books as an inventory write-off.

export class StockAdjustmentsResource {
  constructor(private http: HttpClient) {}

  /** The ledger, newest first. Envelope: `{ data, meta?: { nextBefore } }`. */
  list(opts: StockAdjustmentListOptions = {}) {
    const query: Record<string, string> = {};
    for (const [k, v] of Object.entries(opts)) if (v !== undefined && v !== null) query[k] = String(v);
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/inventory/adjustments',
      query: Object.keys(query).length > 0 ? query : undefined,
    });
  }

  /**
   * Adjust one item's stock. Envelope: `{ data: { adjustment, quantity, unitsWrittenOff, cascade? } }`. 400
   * `stock_adjustment_direction` / `_insufficient` / `_noop` / `_units_invalid` say why one was refused.
   */
  adjust(inventoryItemId: string, body: StockAdjustmentInput, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/inventory/${encodeURIComponent(inventoryItemId)}/adjust`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
