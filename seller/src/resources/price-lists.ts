import type { HttpClient, IdempotencyOpts } from './_shared.js';

/**
 * Price watch lists, the watchlist CSV export and the bulk watch import (docs/PRICE-HISTORY.md). All of it is YOUR
 * account's data. The shapes mirror api-catalog `services/price-history/lists.ts`, `watch-export.ts` and
 * `bulk-import.ts` (the SDK has zero deps, so they are restated here). Money in the CSV is formatted text.
 */
export interface PriceWatchList {
  id: string;
  name: string;
  createdAt: string;
  /** The ids of the watches in the list (see `priceHistory.listWatches`). */
  watchIds: string[];
}

export interface PriceWatchExport {
  filename: string;
  rowCount: number;
  /** The file text (CSV, header row first). */
  csv: string;
}

export type PriceImportStatus = 'added' | 'exists' | 'not_found' | 'invalid' | 'limit' | 'error';
export type PriceImportReason = 'not_https' | 'unsupported_link' | 'not_recognized' | 'bad_barcode' | 'duplicate';

export interface PriceImportInput {
  /** Entries separated by whitespace, commas or semicolons. Pass `text` or `lines`. */
  text?: string;
  lines?: string[];
  /** Also put the watches in this list. */
  listId?: string;
  /** Integer cents; the alert price on every entry. */
  targetPriceCents?: number;
}

export interface PriceImportLineResult {
  index: number;
  line: string;
  status: PriceImportStatus;
  watchId?: string;
  key?: string;
  reason?: PriceImportReason;
}

export interface PriceImportResult {
  results: PriceImportLineResult[];
  summary: { added: number; exists: number; failed: number };
  listed: number;
}

export class PriceListsResource {
  constructor(private http: HttpClient) {}

  /** Your watch lists (up to 20), each with its watch ids. Needs `analytics:read`. */
  list() {
    return this.http.request<{ data: PriceWatchList[] }>({ method: 'GET', path: '/v1/price-lists' });
  }

  /** Create a list (409 past 20 or on a repeated name). Needs `analytics:write`. */
  create(input: { name: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<PriceWatchList>({
      method: 'POST',
      path: '/v1/price-lists',
      body: input,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  rename(listId: string, input: { name: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<{ ok: boolean }>({
      method: 'PATCH',
      path: `/v1/price-lists/${encodeURIComponent(listId)}`,
      body: input,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Delete a list; its watches stay watched. */
  remove(listId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<{ ok: boolean }>({
      method: 'DELETE',
      path: `/v1/price-lists/${encodeURIComponent(listId)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Put watches (1 to 200 watch ids) in a list. */
  addWatches(listId: string, input: { watchIds: string[] }, opts: IdempotencyOpts = {}) {
    return this.http.request<{ added: number }>({
      method: 'POST',
      path: `/v1/price-lists/${encodeURIComponent(listId)}/watches`,
      body: input,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  removeWatch(listId: string, watchId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<{ ok: boolean }>({
      method: 'DELETE',
      path: `/v1/price-lists/${encodeURIComponent(listId)}/watches/${encodeURIComponent(watchId)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** The watchlist (or one list) as CSV text. Needs `analytics:read`. */
  exportCsv(params: { listId?: string } = {}) {
    return this.http.request<PriceWatchExport>({ method: 'GET', path: '/v1/price-lists/export', query: params });
  }

  /** Watch up to 100 items from pasted barcodes, product keys or store links; one result per entry. */
  importWatches(input: PriceImportInput, opts: IdempotencyOpts = {}) {
    return this.http.request<PriceImportResult>({
      method: 'POST',
      path: '/v1/price-lists/import',
      body: input,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
