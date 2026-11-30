import type { HttpClient, JsonObject } from './_shared.js';

/** One item due a restock: its available stock is at or below its reorder point. */
export interface ReorderItem {
  inventoryItemId: string;
  title: string;
  sku: string | null;
  image: string | null;
  available: number;
  /** "Reorder at". */
  reorderPoint: number;
  /** "Restock to"; null when not set. */
  parLevel: number | null;
  /** parLevel minus available; null without a par level. */
  suggestedQty: number | null;
  /** Live sales of the last 30 days. */
  sold30d: number;
  dailyVelocity: number;
  /** Days the available stock lasts at that velocity; null when nothing sold. */
  daysOfCover: number | null;
  /** Unit cost of goods in cents; null when unknown. */
  lastCostCents: number | null;
  preferredSupplier: string | null;
}

export interface ReorderListOptions {
  /** 1-500, default 100. */
  limit?: number;
}

// ─── Reorder points ─────────────────────────────────────────────────────────
//
// The To restock list: items at or below their own reorder point, with the suggested order (par level minus
// available), 30-day velocity, last cost and supplier. Set an item's thresholds with
// `inventory.update(id, { reorderPoint, parLevel, preferredSupplier })` (PATCH /v1/inventory/:id).

export class ReorderPointsResource {
  constructor(private http: HttpClient) {}

  /** Items due a restock, most urgent first. Envelope: `{ data: ReorderItem[], meta: { total } }`. */
  list(opts: ReorderListOptions = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/inventory/reorder',
      query: opts.limit !== undefined ? { limit: String(opts.limit) } : undefined,
    });
  }
}
