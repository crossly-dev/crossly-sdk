import type { HttpClient, IdempotencyOpts, JsonObject } from './_shared.js';

/** Add and/or remove tags on many listings. Max 30 tags a listing, 40 characters a tag; compared case-insensitively. */
export interface ListingTagsBulkEdit {
  listingIds: string[];
  add?: string[];
  remove?: string[];
  /** Report what would change (and the tags on the selection) without writing. */
  dryRun?: boolean;
}

export interface ListingTagRename {
  from: string;
  /** When a listing already has `to` (any case), the two merge. */
  to: string;
}

// ─── Listing tags (what storefront rails and shelves select by) ───

export class ListingTagsResource {
  constructor(private http: HttpClient) {}

  /** Your tags with how many listings carry each, most used first. Envelope: `{ data: [{ tag, count }] }`. */
  list(params: { q?: string; limit?: number } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/listings/tags', query: params });
  }

  /** Deterministic suggestions for one listing. Envelope: `{ data: [{ tag, known }] }`. */
  suggest(listingId: string) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/listings/tags/suggest', query: { listingId } });
  }

  /** Returns `{ matched, changed, capped, selectionTags, dryRun }`. */
  bulk(body: ListingTagsBulkEdit, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/listings/tags/bulk',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Rename (or merge) a tag on every listing. Returns `{ updated, merged, tag }`. */
  rename(body: ListingTagRename, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/listings/tags/rename',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Remove a tag from every listing. Returns `{ updated }`. */
  delete(tag: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/listings/tags/${encodeURIComponent(tag)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
