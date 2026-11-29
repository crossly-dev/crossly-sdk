import type { HttpClient, IdempotencyOpts, JsonObject } from './_shared.js';

export type BulkIdentifyRoute = 'market' | 'magic' | 'auto';
export type BulkMagicMode = 'off' | 'auto' | 'review_all';

export interface BulkBatchOptionsInput {
  detailCrops?: boolean;
  pricingRule?: { percentOfMarket?: number; floorCents?: number; ceilingCents?: number; roundToCents?: number };
  condition?: string;
  templateId?: string;
  grouping?: 'manual' | 'fixed';
  photosPerItem?: number;
  magicMode?: BulkMagicMode;
}

export interface BulkBatchCreate {
  /** Preset id: pokemon, tcg, sports_cards, sneakers, clothing, vinyl, lego, collectibles, electronics, other. */
  preset: string;
  identifyRoute?: BulkIdentifyRoute;
  /** 'crossly' (Crossly Market) and/or platform ids. */
  destinations?: string[];
  options?: BulkBatchOptionsInput;
}

export interface BulkBatchUpdate {
  preset?: string;
  identifyRoute?: BulkIdentifyRoute;
  destinations?: string[];
  options?: BulkBatchOptionsInput;
  /** 'identify' = capture is done. */
  stage?: 'capture' | 'identify' | 'review';
}

export interface BulkItemAppend {
  /** Already-uploaded photo URLs, primary first (1-24). */
  imageUrls: string[];
  backImageUrl?: string;
  scanCaptureId?: string;
  identifyRoute?: BulkIdentifyRoute;
  title?: string;
  position?: number;
}

export interface BulkItemUpdate {
  skuId?: string | null;
  variantId?: string | null;
  priceCents?: number | null;
  quantity?: number;
  costBasisCents?: number | null;
  condition?: string | null;
  status?: 'resolved' | 'skipped';
  imageUrls?: string[];
  backImageUrl?: string | null;
  title?: string | null;
  identifyRoute?: BulkIdentifyRoute | null;
  magicDraftId?: string | null;
  scanCaptureId?: string | null;
  position?: number;
}

export interface BulkIdentifyRequest {
  route?: BulkIdentifyRoute;
  itemIds?: string[];
  magicMode?: BulkMagicMode;
}

export interface BulkPublishRequest {
  itemIds?: string[];
  destinations?: string[];
  /** false (default) = drafts only; true = publish to destinations now. */
  live?: boolean;
  /** Add quantity to an existing matching listing instead of a twin (default true). */
  mergeDuplicates?: boolean;
}

// ─── Bulk list batches (capture → identify → review → publish) ──────────────

export class BulkBatchesResource {
  constructor(private http: HttpClient) {}

  /** Recent batches, newest first. Envelope: `{ data }`. */
  list(params: { limit?: number } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/bulk-batches', query: params });
  }
  /** One batch: `{ batch, items, skus }`, items in capture order. */
  get(id: string) {
    return this.http.request<JsonObject>({ method: 'GET', path: `/v1/bulk-batches/${encodeURIComponent(id)}` });
  }
  create(body: BulkBatchCreate, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/bulk-batches',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  update(id: string, body: BulkBatchUpdate, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PATCH',
      path: `/v1/bulk-batches/${encodeURIComponent(id)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  delete(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/bulk-batches/${encodeURIComponent(id)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Append one item (every photo of it). */
  addItem(batchId: string, body: BulkItemAppend, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/bulk-batches/${encodeURIComponent(batchId)}/items`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  updateItem(itemId: string, body: BulkItemUpdate, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PATCH',
      path: `/v1/bulk-batches/items/${encodeURIComponent(itemId)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  deleteItem(itemId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/bulk-batches/items/${encodeURIComponent(itemId)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Bulk-edit a selection (price, quantity, condition, cost, status, route). */
  updateItems(
    batchId: string,
    itemIds: string[],
    patch: Omit<
      BulkItemUpdate,
      'skuId' | 'variantId' | 'imageUrls' | 'backImageUrl' | 'title' | 'magicDraftId' | 'scanCaptureId' | 'position'
    >,
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/bulk-batches/${encodeURIComponent(batchId)}/items/bulk`,
      body: { itemIds, patch },
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Identify: Crossly Market, Magic List, or auto. Runs in the background; poll get(). */
  identify(batchId: string, body: BulkIdentifyRequest = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/bulk-batches/${encodeURIComponent(batchId)}/identify`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Publish reviewed items: drafts only by default, or live on destinations. */
  publish(batchId: string, body: BulkPublishRequest = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/bulk-batches/${encodeURIComponent(batchId)}/publish`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
