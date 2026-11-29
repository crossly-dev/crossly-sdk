import type { HttpClient, IdempotencyOpts, StoreOpts } from './_shared.js';

/** A named SKU template of one store. Tokens: item_name, brand, category, condition, color, size, price, source,
 *  list_date (or date), year, month, seq, rand — e.g. `{brand}_{item_name}_{list_date}`. */
export interface SkuPreset {
  id: string;
  name: string;
  template: string;
  /** The store's default: auto-fills the SKU of a new listing created without one. */
  isDefault: boolean;
  storefrontId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SkuPresetList {
  data: SkuPreset[];
  meta?: {
    defaultPresetId: string | null;
    /** What new listings in this store auto-fill from now: the default preset, the legacy account template, or none. */
    autoFill: { template: string | null; source: 'preset' | 'legacy' | 'none' };
  };
}

export interface SkuPresetInput {
  name: string;
  template: string;
  isDefault?: boolean;
}

export interface SkuPresetFields {
  item_name?: string | null;
  brand?: string | null;
  category?: string | null;
  condition?: string | null;
  color?: string | null;
  size?: string | null;
  price?: number | string | null;
  source?: string | null;
}

export interface SkuPreview {
  sku: string | null;
  template: string;
  presetId: string | null;
  /** True when generated against the sample listing (no fields sent). */
  sample: boolean;
}

/** SKU presets, per store (`storefrontId`, else the client's store, else the default store). */
export class SkuPresetsResource {
  constructor(private http: HttpClient) {}

  list(opts: StoreOpts = {}) {
    return this.http.request<SkuPresetList>({ method: 'GET', path: '/v1/sku-presets', storefrontId: opts.storefrontId });
  }

  get(id: string, opts: StoreOpts = {}) {
    return this.http.request<SkuPreset>({
      method: 'GET',
      path: `/v1/sku-presets/${encodeURIComponent(id)}`,
      storefrontId: opts.storefrontId,
    });
  }

  create(body: SkuPresetInput, opts: StoreOpts & IdempotencyOpts = {}) {
    return this.http.request<SkuPreset>({
      method: 'POST',
      path: '/v1/sku-presets',
      body,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  update(id: string, body: Partial<SkuPresetInput>, opts: StoreOpts & IdempotencyOpts = {}) {
    return this.http.request<SkuPreset>({
      method: 'PATCH',
      path: `/v1/sku-presets/${encodeURIComponent(id)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  delete(id: string, opts: StoreOpts & IdempotencyOpts = {}) {
    return this.http.request<{ deleted: true; id: string }>({
      method: 'DELETE',
      path: `/v1/sku-presets/${encodeURIComponent(id)}`,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  /** Make a preset the store's default (auto-fills new listings); null clears it (manual SKUs). */
  setDefault(presetId: string | null, opts: StoreOpts & IdempotencyOpts = {}) {
    return this.http.request<SkuPresetList>({
      method: 'PUT',
      path: '/v1/sku-presets/default',
      body: { presetId },
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  /** Generate a SKU from a saved preset or an unsaved template; nothing is written. */
  preview(body: { presetId?: string; template?: string; fields?: SkuPresetFields }, opts: StoreOpts = {}) {
    return this.http.request<SkuPreview>({
      method: 'POST',
      path: '/v1/sku-presets/preview',
      body,
      storefrontId: opts.storefrontId,
    });
  }
}
