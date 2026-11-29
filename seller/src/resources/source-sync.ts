import type { HttpClient, JsonObject, IdempotencyOpts } from './_shared.js';

/** Stores that can be a continuous-sync SOURCE. */
export type SourceSyncPlatform = 'shopify' | 'woocommerce' | 'bigcommerce' | 'wix' | 'squarespace' | 'lightspeed_r' | 'lightspeed_x';

/** In-store POS sources: stock is per shop/outlet and never a source-owned field. */
export type PosPlatform = 'lightspeed_r' | 'lightspeed_x' | 'square';

export interface PosLocations {
  platform: PosPlatform;
  /** 'shop' (R-Series), 'outlet' (X-Series) or 'location' (Square). */
  label: 'shop' | 'outlet' | 'location';
  selectedId: string | null;
  locations: Array<{ id: string; name: string }>;
}

/** Fields a store can own. A source-owned field follows the store on every
 *  change; anything else is Crossly-owned and never written by a sync. */
export type SourceSyncField = 'title' | 'description' | 'price' | 'images' | 'quantity' | 'sku' | 'brand' | 'tags';

export interface SourceSyncSettingsUpdate {
  /** Turn continuous sync on/off. Turning it on registers the store's product webhooks and starts a first reconcile. */
  enabled?: boolean;
  /** Fields the store owns. Default: title, description, price, images, quantity. */
  sourceOwnedFields?: SourceSyncField[];
  /** Create Crossly listings for products added to the store (default true). */
  importNewProducts?: boolean;
  /** A product removed/unpublished on the store: delist it on every channel, or only mark the store's copy removed. */
  onSourceDelete?: 'delist_everywhere' | 'source_only';
  /** Crosslist newly imported products automatically. */
  autoExportEnabled?: boolean;
  /** Channels auto-export publishes to (must be connected). */
  autoExportPlatforms?: string[];
}

export interface SourceSyncStatus {
  platform: SourceSyncPlatform;
  connected: boolean;
  /** True when the store pushes product webhooks (instant); false = reconcile poll only. */
  webhooks: boolean;
  settings: Required<SourceSyncSettingsUpdate>;
  webhooksRegisteredAt: string | null;
  webhookError: string | null;
  lastEventAt: string | null;
  lastReconciledAt: string | null;
  lastError: string | null;
  linkedProducts: number;
}

// ─── Source-store sync (continuous import + auto-export) ────────────────────

export class SourceSyncResource {
  constructor(private http: HttpClient) {}

  /** Every source-capable store with its sync settings and status. Envelope: `{ data }`. */
  list() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/source-sync' });
  }
  /** Recent sync activity (webhook deliveries and reconcile changes) with outcomes. Envelope: `{ data }`. */
  events(params: { platform?: SourceSyncPlatform; limit?: number } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/source-sync/events', query: params });
  }
  /** Update one store's sync settings; returns its status. */
  update(platform: SourceSyncPlatform, body: SourceSyncSettingsUpdate, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PATCH',
      path: `/v1/source-sync/${encodeURIComponent(platform)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** POS only: the shops/outlets on the account and the one stock + sales sync with. */
  locations(platform: PosPlatform) {
    return this.http.request<PosLocations>({ method: 'GET', path: `/v1/source-sync/${encodeURIComponent(platform)}/locations` });
  }
  /** POS only: choose the shop/outlet whose stock and sales Crossly syncs (one `locations` lists). */
  setLocation(platform: PosPlatform, locationId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<PosLocations>({
      method: 'PUT',
      path: `/v1/source-sync/${encodeURIComponent(platform)}/location`,
      body: { locationId },
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Reconcile a store now: re-read its catalogue and apply every change (background; 202). */
  syncNow(platform: SourceSyncPlatform, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/source-sync/${encodeURIComponent(platform)}/sync`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
