import type { HttpClient, IdempotencyOpts, JsonObject } from './_shared.js';

/** One item in a kit. */
export interface KitComponent {
  componentItemId: string;
  /** Units of this item one kit uses. */
  qty: number;
  title: string;
  sku: string | null;
  image: string | null;
  /** The item's available stock. */
  available: number;
  /** Complete kits this item alone allows (floor(available / qty)). */
  kitsPossible: number;
  /** True for the item that limits the kit. */
  limiting: boolean;
}

/** An inventory kit: an item made of other items, its stock derived from them. */
export interface InventoryKit {
  inventoryItemId: string;
  isKit: boolean;
  /** Complete kits the components make now: what the kit's marketplaces advertise. */
  available: number;
  components: KitComponent[];
}

export interface SetKitInput {
  /** The full contents; an empty list turns the item back into a plain item. */
  components: Array<{ componentItemId: string; qty: number }>;
  /** Push the kit's new count to its marketplaces. Default true. */
  syncMarketplaces?: boolean;
}

// ─── Inventory kits ─────────────────────────────────────────────────────────
//
// A kit (composite SKU) is an inventory item made of other items: a card lot, a gift set, a multi-pack. Its
// available count is how many complete kits its components make; selling it takes the components off the shelf,
// and the new counts are pushed to every marketplace the kit and its components are listed on. A kit is never part
// of another kit. List kits with `inventory.list({ kits: 'true' })` (GET /v1/inventory?kits=true).

export class InventoryKitsResource {
  constructor(private http: HttpClient) {}

  /** A kit's contents. Envelope: `{ data: InventoryKit }`. A plain item returns `isKit: false`. */
  get(inventoryItemId: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/inventory/${encodeURIComponent(inventoryItemId)}/kit`,
    });
  }

  /** Replace a kit's contents. Envelope: `{ data: { kit: InventoryKit, cascade? } }`. */
  set(inventoryItemId: string, body: SetKitInput, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PUT',
      path: `/v1/inventory/${encodeURIComponent(inventoryItemId)}/kit`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
