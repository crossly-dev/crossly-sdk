import type { HttpClient, JsonObject, IdempotencyOpts } from './_shared.js';

/** A set's filters — all optional, evaluated live. See the API docs for field meanings. */
export interface ProductSetFilters {
  search?: string;
  statuses?: Array<'draft' | 'active' | 'sold' | 'paused' | 'archived'>;
  categories?: string[];
  brands?: string[];
  tags?: string[];
  tagsMatch?: 'any' | 'all';
  minPrice?: number;
  maxPrice?: number;
  listedOn?: string[];
  notListedOn?: string[];
  stock?: 'in_stock' | 'out_of_stock';
  minQuantity?: number;
  maxQuantity?: number;
  minAgeDays?: number;
  maxAgeDays?: number;
}

export interface ProductSet {
  id: string;
  name: string;
  description: string | null;
  filters: ProductSetFilters | null;
  includedCount: number;
  excludedCount: number;
  memberCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductSetCreate {
  name: string;
  description?: string | null;
  filters?: ProductSetFilters | null;
  listingIds?: string[];
}

export interface ProductSetUpdate {
  name?: string;
  description?: string | null;
  filters?: ProductSetFilters | null;
}

export interface ProductSetMembersEdit {
  add?: string[];
  exclude?: string[];
  remove?: string[];
}

export interface ProductSetBulk {
  action: 'delist' | 'relist' | 'check-status';
  platforms?: string[];
  confirmOverFreeQuota?: boolean;
}

// ─── Saved product sets (reusable, dynamically-evaluated groups of listings) ───

export class ProductSetsResource {
  constructor(private http: HttpClient) {}

  /** List your sets with live member counts. Envelope: `{ data }`. */
  list() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/product-sets' });
  }

  get(id: string) {
    return this.http.request<JsonObject>({ method: 'GET', path: `/v1/product-sets/${encodeURIComponent(id)}` });
  }

  /** Evaluate the set now and return a page of its member listings. */
  members(id: string, params: { page?: number; limit?: number } = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/product-sets/${encodeURIComponent(id)}/members`,
      query: params,
    });
  }

  create(body: ProductSetCreate, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/product-sets',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  update(id: string, body: ProductSetUpdate, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PATCH',
      path: `/v1/product-sets/${encodeURIComponent(id)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Add / exclude / remove explicit picks. */
  editMembers(id: string, body: ProductSetMembersEdit, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/product-sets/${encodeURIComponent(id)}/members`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Run a bulk action (delist / relist / check-status) against the set's current members. */
  bulk(id: string, body: ProductSetBulk, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/product-sets/${encodeURIComponent(id)}/bulk`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  delete(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/product-sets/${encodeURIComponent(id)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
