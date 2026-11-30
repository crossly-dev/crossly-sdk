import type { HttpClient, IdempotencyOpts, StoreOpts } from './_shared.js';

/** What a location is. Any kind may sit under any other. */
export type InventoryLocationKind = 'warehouse' | 'zone' | 'shelf' | 'bin';

export interface InventoryLocation {
  id: string;
  storeId: string | null;
  /** The location it sits in; null = a root. */
  parentId: string | null;
  kind: InventoryLocationKind;
  /** What is printed on the shelf ("A-3"). */
  code: string;
  name: string | null;
  /** Units it holds at most; null = no limit. */
  capacity: number | null;
  sortOrder: number;
  archivedAt: string | null;
  itemCount: number;
  unitCount: number;
  /** Units there now. */
  used: number;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryLocationContents {
  location: InventoryLocation;
  /** Codes from the root down, this one last. */
  path: string[];
  children: InventoryLocation[];
  items: Array<{
    id: string;
    title: string | null;
    sku: string | null;
    imageUrl: string | null;
    quantity: number;
    quantityAvailable: number;
    unitsElsewhere: number;
  }>;
  units: Array<{ id: string; inventoryItemId: string; title: string | null; sku: string | null; status: string }>;
  fill: { used: number; capacity: number; ratio: number; percent: number; state: 'ok' | 'near' | 'full' | 'over'; free: number } | null;
}

export interface InventoryLocationInput {
  parentId?: string | null;
  kind?: InventoryLocationKind;
  code: string;
  name?: string | null;
  capacity?: number | null;
  sortOrder?: number;
}

export type InventoryLocationPatch = Partial<InventoryLocationInput>;

export interface InventoryMoveInput {
  /** Inventory item ids. */
  ids?: string[];
  /** Identified unit ids, for copies kept in another bin. */
  unitIds?: string[];
  /** The location; null clears it. */
  locationId: string | null;
}

export interface InventoryMoveResult {
  locationId: string | null;
  moved: number;
  unitsMoved: number;
  skipped: string[];
}

// ─── Inventory locations ────────────────────────────────────────────────────
//
// The store's storage as a tree: warehouses, zones, shelves and bins. An item's location sets its storage bin to the
// location's code; pick lists walk the tree in order. Per store (`storefrontId`, else the client's, else the default).

export class InventoryLocationsResource {
  constructor(private http: HttpClient) {}

  /** Every location of the store, flat with `parentId`; `archived: true` adds archived ones. Envelope `{ data }`. */
  list(opts: StoreOpts & { archived?: boolean } = {}) {
    return this.http.request<{ data: InventoryLocation[] }>({
      method: 'GET',
      path: '/v1/locations',
      query: opts.archived ? { archived: 'true' } : undefined,
      storefrontId: opts.storefrontId,
    });
  }

  /** What is in one location: items, placed units, children, path, capacity fill. */
  contents(id: string) {
    return this.http.request<{ data: InventoryLocationContents }>({
      method: 'GET',
      path: `/v1/locations/${encodeURIComponent(id)}/contents`,
    });
  }

  /** Create a location. 409 `location_code_taken` when a sibling has the code. */
  create(body: InventoryLocationInput, opts: StoreOpts & IdempotencyOpts = {}) {
    return this.http.request<{ data: InventoryLocation }>({
      method: 'POST',
      path: '/v1/locations',
      body,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  /** Change a location (code, name, kind, capacity, parent, order). */
  update(id: string, body: InventoryLocationPatch, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: InventoryLocation }>({
      method: 'PATCH',
      path: `/v1/locations/${encodeURIComponent(id)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Archive a location. 409 `location_not_empty` while it holds anything. */
  archive(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: InventoryLocation }>({
      method: 'DELETE',
      path: `/v1/locations/${encodeURIComponent(id)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Move items (and units) to a location, or clear it with `locationId: null`. */
  moveItems(body: InventoryMoveInput, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: InventoryMoveResult }>({
      method: 'POST',
      path: '/v1/inventory/move',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
