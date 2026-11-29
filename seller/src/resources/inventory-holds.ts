import type { HttpClient, JsonObject, IdempotencyOpts } from './_shared.js';

/** The programs that can hold stock. `manual` is the seller setting units aside by hand. */
export type InventoryHoldSourceKind =
  | 'wholesale_quote'
  | 'rental_booking'
  | 'live_lineup'
  | 'cart'
  | 'vault_submission'
  | 'consignment'
  | 'manual';

/** Why a hold ended. */
export type InventoryHoldReleaseReason = 'released' | 'converted' | 'expired' | 'cancelled' | 'superseded';

/** `lapsed` = past its expiry but not released yet: its units are still off sale until it is. */
export type InventoryHoldState = 'active' | 'lapsed' | 'released';

export interface InventoryHold {
  id: string;
  inventoryItemId: string;
  unitId: string | null;
  qty: number;
  sourceKind: InventoryHoldSourceKind;
  /** The program's own record (the quote, the booking, the show). */
  sourceId: string | null;
  label: string | null;
  note: string | null;
  expiresAt: string | null;
  releasedAt: string | null;
  releaseReason: InventoryHoldReleaseReason | null;
  createdAt: string;
  state: InventoryHoldState;
}

export interface InventoryHoldIssue {
  kind: 'held_but_listed' | 'expired_hold_unreleased';
  inventoryItemId: string;
  title: string | null;
  sku: string | null;
  heldQty: number;
  quantityAvailable: number;
  liveListings: number;
  holdIds: string[];
}

// ─── Inventory holds ledger ─────────────────────────────────────────────────
//
// `quantityReserved` on an item is derived: units owed to open orders plus units under holds in force. A hold says
// WHY a unit on the shelf is not for sale: which program set it aside, how many, until when. Orders always win a
// unit over a hold.

export class InventoryHoldsResource {
  constructor(private http: HttpClient) {}

  /** Holds on an item, in force by default; `history: true` adds released ones. Envelope: `{ data }`. */
  list(inventoryItemId: string, opts: { history?: boolean } = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/inventory/${encodeURIComponent(inventoryItemId)}/holds`,
      query: opts.history ? { history: 'true' } : undefined,
    });
  }

  /** Release a hold now: its units go back on sale. 409 `hold_already_released` when it already ended. */
  release(holdId: string, body: { reason?: 'released' | 'cancelled' } = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/inventory/holds/${encodeURIComponent(holdId)}/release`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Stock problems the ledger finds: held but still listed, and expired holds not released. */
  issues() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/inventory/holds/issues' });
  }
}
