import type { HttpClient, IdempotencyOpts } from './_shared.js';

/**
 * A group of store settings that can be copied between your stores (mirrors @crosslister/shared/store-settings
 * STORE_SETTING_FAMILIES; the SDK has zero deps). Price rules, field rules and detected events are kept once per
 * account, so every store already uses the same ones: a copy reports them `shared`.
 */
export type StoreSettingsFamily =
  | 'listing-defaults'
  | 'shipping'
  | 'packing-slip'
  | 'restock'
  | 'channel-inventory'
  | 'price-rules'
  | 'field-rules'
  | 'policies'
  | 'vacation'
  | 'detected-events'
  | 'automation'
  | 'ai-config'
  | 'product-feeds'
  | 'smart-actions'
  | 'external-sales'
  | 'currency';

/** `merge` (default): add what a target store lacks, never change what it chose. `replace`: make it match the source. */
export type StoreSettingsCopyMode = 'merge' | 'replace';

export interface StoreSettingsCopyInput {
  fromStorefrontId: string;
  /** At most 50; the source is skipped if listed. */
  toStorefrontIds: string[];
  /** Default `'all'`. */
  families?: StoreSettingsFamily[] | 'all';
  mode?: StoreSettingsCopyMode;
}

/** One group's counts, in rows (a settings body is one row). */
export interface StoreSettingsFamilyCopy {
  family: StoreSettingsFamily;
  add: number;
  overwrite: number;
  skip: number;
  remove: number;
  /** Kept once per account: nothing to copy. */
  shared: boolean;
}

export interface StoreSettingsCopyResult {
  mode: StoreSettingsCopyMode;
  fromStorefrontId: string;
  stores: Array<{ storefrontId: string; storeName: string; families: StoreSettingsFamilyCopy[] }>;
}

/** A settings file: what `exportSettings` returns and `importSettings` takes. Never holds secrets or ids. */
export interface StoreSettingsFile {
  format: 'crossly.store-settings';
  version: number;
  exportedAt: string;
  store: { name: string };
  /** One entry per group: its settings `body`, or a row family's `rows` (policies, shipping, product feeds). */
  families: Partial<Record<StoreSettingsFamily, { body?: Record<string, unknown>; rows?: unknown; shared?: boolean }>>;
}

export interface StoreSettingsImportInput {
  /** The store to import into. */
  storefrontId: string;
  document: StoreSettingsFile;
  /** Default `'all'`: every group the file holds. */
  families?: StoreSettingsFamily[] | 'all';
  mode?: StoreSettingsCopyMode;
}

export interface StoreSettingsImportResult {
  mode: StoreSettingsCopyMode;
  /** True for `previewImport`: nothing was written. */
  dryRun: boolean;
  storefrontId: string;
  storeName: string;
  families: StoreSettingsFamilyCopy[];
}

// ─── Copy settings between your stores ──────────

export class StoreSettingsCopyResource {
  constructor(private http: HttpClient) {}

  /** What `copy` would do, per target store and group. Writes nothing. Requires `storefronts:read`. */
  preview(input: StoreSettingsCopyInput) {
    const families = input.families === undefined || input.families === 'all' ? 'all' : input.families.join(',');
    return this.http.request<StoreSettingsCopyResult>({
      method: 'GET',
      path: '/v1/store-settings/copy/preview',
      query: {
        fromStorefrontId: input.fromStorefrontId,
        toStorefrontIds: input.toStorefrontIds.join(','),
        families,
        mode: input.mode ?? 'merge',
      },
    });
  }

  /** Copy the groups to every target store; one Activity entry on each. Requires `storefronts:write`. */
  copy(input: StoreSettingsCopyInput, opts: IdempotencyOpts = {}) {
    return this.http.request<StoreSettingsCopyResult>({
      method: 'POST',
      path: '/v1/store-settings/copy',
      body: { ...input },
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** One store's settings as a file (default every group). Requires `storefronts:read`. */
  exportSettings(storefrontId: string, families: StoreSettingsFamily[] | 'all' = 'all') {
    return this.http.request<StoreSettingsFile>({
      method: 'GET',
      path: '/v1/store-settings/export',
      query: { storefrontId, families: families === 'all' ? 'all' : families.join(',') },
    });
  }

  /** What `importSettings` would do, per group. Writes nothing. Requires `storefronts:read`. */
  previewImport(input: StoreSettingsImportInput) {
    return this.http.request<StoreSettingsImportResult>({
      method: 'POST',
      path: '/v1/store-settings/import/preview',
      body: { ...input },
    });
  }

  /** Import a settings file into a store; one Activity entry on it. Requires `storefronts:write`. */
  importSettings(input: StoreSettingsImportInput, opts: IdempotencyOpts = {}) {
    return this.http.request<StoreSettingsImportResult>({
      method: 'POST',
      path: '/v1/store-settings/import',
      body: { ...input },
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
