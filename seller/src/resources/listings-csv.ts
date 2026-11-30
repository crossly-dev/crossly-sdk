import type { HttpClient, IdempotencyOpts } from './_shared.js';

/**
 * Listings CSV round trip: /v1/listings/csv/*. Mirrors @crosslister/shared/listings-csv (the SDK has zero deps).
 *
 * A column is a `key` and a `header`. Master keys: id, title, description, price, currency, sku, brand, condition,
 * size, color, tags, category, quantity, status, weight_lb, weight_oz, length_in, width_in, height_in, photos,
 * created_at, updated_at. Marketplace keys: `<platform>:status|url|price|listed_at` (`ebay:price`). Headers are
 * yours to rename; an import maps them back to keys.
 */
export interface ListingsCsvColumn {
  key: string;
  header: string;
}

export interface ListingsCsvColumnDef extends ListingsCsvColumn {
  /** key = the Id (update vs add), write = read back, create = read back on new rows only, read_only = ignored. */
  import: 'key' | 'write' | 'create' | 'read_only';
  platform?: string;
  field?: 'status' | 'url' | 'price' | 'listed_at';
}

export interface ListingsCsvPreset {
  id: string;
  name: string;
  columns: ListingsCsvColumn[];
}

export interface ListingsCsvColumnsView {
  columns: ListingsCsvColumnDef[];
  presets: ListingsCsvPreset[];
}

export interface ListingsCsvExportBody {
  /** The listings list query (status, platforms, search, tags, dates, …); page and limit are ignored. */
  filter?: Record<string, string | number | boolean>;
  listingIds?: string[];
  /** Default: every column. */
  columns?: ListingsCsvColumn[];
}

export interface ListingsCsvImportBody {
  csv: string;
  /** Header → column key ('' skips it); headers left out are matched automatically. */
  mapping?: Record<string, string>;
}

export interface ListingsCsvIssue {
  line: number;
  column: string | null;
  message: string;
}

export interface ListingsCsvValidation {
  ok: boolean;
  totalRows: number;
  creates: number;
  updates: number;
  unchanged: number;
  issueCount: number;
  issues: ListingsCsvIssue[];
  columns: Array<{ header: string; key: string | null; import: ListingsCsvColumnDef['import'] | null }>;
  rows: Array<{ line: number; action: 'create' | 'update' | 'unchanged'; id: string | null; title: string | null }>;
  maxRows: number;
}

export interface ListingsCsvCommitResult extends Omit<ListingsCsvValidation, 'ok' | 'issues' | 'issueCount'> {
  createdListingIds: string[];
  bulkJobIds: string[];
  changeSetIds: string[];
  updateErrors: Array<{ id: string; status: 'not_found' | 'error'; error?: string }>;
}

// ─── Listings CSV export / import ──────────

export class ListingsCsvResource {
  constructor(private http: HttpClient) {}

  /** Every exportable column (master + each connected marketplace) and the store's saved presets. `listings:read`. */
  columns() {
    return this.http.request<{ data: ListingsCsvColumnsView }>({ method: 'GET', path: '/v1/listings/csv/columns' });
  }

  /** Replace the store's saved column presets (a preset without an id gets one). `listings:write`. */
  savePresets(body: { presets: Array<Omit<ListingsCsvPreset, 'id'> & { id?: string }> }, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: { presets: ListingsCsvPreset[] } }>({
      method: 'PUT',
      path: '/v1/listings/csv/presets',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** The CSV text. Keep the Id column so a re-import updates instead of adding. `listings:read`. */
  export(body: ListingsCsvExportBody = {}) {
    return this.http.request<string>({ method: 'POST', path: '/v1/listings/csv/export', body });
  }

  /** Check every row; nothing is written. Run before `import`. `listings:write`. */
  validateImport(body: ListingsCsvImportBody) {
    return this.http.request<{ data: ListingsCsvValidation }>({
      method: 'POST',
      path: '/v1/listings/csv/import/validate',
      body,
    });
  }

  /** All or nothing: any row problem is a 400 (details.issues) and nothing is written. `listings:write`. */
  import(body: ListingsCsvImportBody, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: ListingsCsvCommitResult }>({
      method: 'POST',
      path: '/v1/listings/csv/import/commit',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
