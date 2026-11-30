/**
 * The SDK's inventory resource (`client.inventory`), split out of catalog.ts at the 650-line cap; catalog.ts
 * re-exports it.
 */
import type { HttpClient, IdempotencyOpts, JsonObject, PaginationParams, Platform } from './_shared.js';
import type { StaleListingsPage, StaleListingsParams } from './inventory-stale.js';
import type { GetInventoryAgingResponse, GetInventorySellThroughResponse } from '../generated/api-types.js';
import type { BulkQuantityBody, BulkQuantityResult } from './inventory-bulk-quantity.js';

export class InventoryResource {
  constructor(private http: HttpClient) {}

  /**
   * Unsold stock by days since first listed (unlisted, 0-7, 7-30, 30-90, 90+): items, units, known cost (items
   * without a cost counted separately) and listed value. Requires `analytics:read`. The full inventory page
   * (worst listings, shelf history, velocity) is `analytics.inventory()`.
   */
  aging() {
    return this.http.request<GetInventoryAgingResponse>({ method: 'GET', path: '/v1/inventory/aging' });
  }
  /**
   * Cohort sell-through: of the items first listed in the window (default 30-60 days ago), the share sold within
   * 30 days of listing (`rate`, over `n` mature items; `immature` ones left out), and the change vs the previous
   * window in percentage points (`pp`).
   */
  sellThrough(params: { start?: string; end?: string } = {}) {
    return this.http.request<GetInventorySellThroughResponse>({
      method: 'GET',
      path: '/v1/inventory/sell-through',
      query: params,
    });
  }
  /**
   * Stale listings: active listings live at least `days` (60, 90 default, 180) since they first went live, oldest
   * first, with known shelf cost (null when unknown) and the cost tied up in the whole set. Requires `analytics:read`.
   */
  stale(params: StaleListingsParams = {}) {
    return this.http.request<{ data: StaleListingsPage }>({ method: 'GET', path: '/v1/inventory/stale', query: params });
  }
  /** Portfolio value of unsold stock over time, oldest first. */
  valueHistory(params: { days?: number } = {}) {
    return this.http.request<{ data: { points: JsonObject[]; collectingSince: string | null } }>({
      method: 'GET',
      path: '/v1/inventory/value-history',
      query: params,
    });
  }

  /**
   * `kind`: physical goods or Web3 assets (NFTs from a linked wallet); omit for both.
   * `platforms`: comma list ("ebay,vinted") — items live on any of them;
   * `platformMode: 'not_listed'` inverts it (live on none).
   * `sku`: exact SKU lookup. `updatedSince` (ISO 8601): only items created or changed since then, oldest
   * change first: poll with the `updatedAt` of the last item you saw.
   */
  list(
    params: PaginationParams & {
      search?: string;
      status?: 'active' | 'sold' | 'archived';
      kind?: 'physical' | 'web3';
      platforms?: string;
      platformMode?: 'listed' | 'not_listed';
      sku?: string;
      updatedSince?: string;
      assignee?: string; // work assignment: me | none | any | member id (see workAssignment)
      kits?: 'true' | 'false'; // 'true' = only kits (inventoryKits), 'false' = only plain items
    } = {},
  ) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/inventory', query: params });
  }
  /** Items that are the same physical thing → one. Stock is not summed; the rest are archived. */
  merge(body: { keepItemId: string; mergeItemIds: string[] }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/inventory/merge',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  get(id: string) {
    return this.http.request<JsonObject>({ method: 'GET', path: `/v1/inventory/${encodeURIComponent(id)}` });
  }
  getActivity(id: string, params: { limit?: number } = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/inventory/${encodeURIComponent(id)}/activity`,
      query: params,
    });
  }
  /**
   * Create an item. `costBasisCents`: what one unit costs you (net profit). `supplier`: where it comes from,
   * `{ name, kind: 'retailer' | 'wholesale', productUrl, productId, sku, handlingTimeDays, shipFromRegion }`
   * (undeclared kind = retailer). Crossly never orders from the supplier; the source decides which marketplaces may
   * carry the item (dropship policy) and the listing's handling time. Both also settable with `update`.
   * `reorderPoint` ("Reorder at"), `parLevel` ("Restock to") and `preferredSupplier` feed the To restock list
   * (`reorderPoints.list()`); also settable with `update` (null clears).
   */
  create(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/inventory',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Edit a listing. `storefrontId` (optional, Crossly only) moves its Crossly copy into that store. */
  update(id: string, body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PATCH',
      path: `/v1/inventory/${encodeURIComponent(id)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  archive(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/inventory/${encodeURIComponent(id)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  // ─── Spreadsheet round-trip ────────────────────────────────────────────

  /**
   * Import a CSV.
   *
   * Rows whose `sku` matches an item already on file UPDATE that item; rows
   * without a usable SKU are added. That is what makes export → edit → import
   * an update rather than a second copy of everything — strip the sku column
   * and you will insert duplicates.
   *
   * Pass `dryRun: true` first. The response reports how many rows would be
   * added, updated and skipped without writing anything, which is the
   * difference between catching a bad mapping and finding it in the seller's
   * catalogue afterwards.
   */
  importCsv(body: { csv: string; dryRun?: boolean }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/inventory/csv/import',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Export inventory as CSV text. Round-trips back through `importCsv`. */
  exportCsv(body: { itemIds?: string[] } = {}) {
    return this.http.request<string>({
      method: 'POST',
      path: '/v1/inventory/csv/export',
      body,
    });
  }

  // ─── Bulk inventory operations ─────────────────────────────────────────
  bulkLabels(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/inventory/bulk-labels',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * Set / add / subtract stock across many items at once.
   *
   * Separate from `bulkLabels` and friends because stock is mirrored by the
   * marketplaces: the numbers change immediately, and the returned
   * `bulkJobId` tracks the push to every live listing. Anything dropping to 0
   * is delisted rather than left buyable.
   *
   * Two bodies: `{ ids, mode, value }` applies one value to every id;
   * `{ mode: 'set', items: [{ id, quantity }] }` sets each item to its own
   * stock (1-5000 items, each id once). Either is one call and one bulkJobId.
   *
   * `skipped` counts ids that did not move — already at that number, or not
   * this seller's.
   */
  bulkQuantity(body: BulkQuantityBody, opts: IdempotencyOpts = {}) {
    return this.http.request<BulkQuantityResult>({
      method: 'POST',
      path: '/v1/inventory/bulk-quantity',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  bulkArchive(ids: string[], opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/inventory/bulk-archive',
      body: { ids },
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Undo bulkArchive: items return as active (stock left) or sold_out. */
  bulkRestore(ids: string[], opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/inventory/bulk-restore',
      body: { ids },
      idempotencyKey: opts.idempotencyKey,
    });
  }
  bulkDelete(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/inventory/bulk-delete',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  labelsStats() {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/inventory/labels/stats',
    });
  }
  labelsRename(body: { from: string; to: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/inventory/labels/rename',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  // ─── Discovery helpers (facets / ids / sku / labels) ──────────────────
  /** Distinct brands + main categories across inventory. */
  facets() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/inventory/facets' });
  }
  /** Filter → matching id list. Canonical bulk-action driver. */
  ids(params: { status?: string; search?: string; category?: string; platform?: Platform; labels?: string } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/inventory/ids', query: params });
  }
  /** Check whether a SKU is already used on this user's inventory. */
  skuExists(sku: string) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/inventory/sku-exists', query: { sku } });
  }
  /** All distinct labels across this user's inventory. */
  labels() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/inventory/labels' });
  }
}
