import type { HttpClient, IdempotencyOpts } from './_shared.js';

/** One cleanup step. At most one background (`white_bg` or one `color_bg:#rrggbb`). */
export type PhotoCleanupOp =
  | 'remove_bg'
  | 'white_bg'
  | `color_bg:#${string}`
  | 'auto_crop'
  | 'square_pad'
  | 'shadow';

/** `POST /v1/listings/photos/cleanup`: listings, or a bulk-list batch (optionally some of its items). */
export interface PhotoCleanupRequest {
  listingIds?: string[];
  bulkBatchId?: string;
  batchItemIds?: string[];
  ops: PhotoCleanupOp[];
  /** `cover` = the first photo only; `all` (default) = every photo. */
  photoScope?: 'cover' | 'all';
  /** Also update the photos on the marketplaces each listing is live on. Default false: Crossly only. */
  pushToMarketplaces?: boolean;
}

export interface PhotoCleanupStarted {
  jobId: string;
  targets: number;
  photos: number;
  ops: string[];
  /** Photo edits left this month after this job, at most; null = unlimited. */
  remainingEdits: number | null;
}

export interface PhotoCleanupVariant {
  id: string;
  listingId: string | null;
  batchItemId: string | null;
  position: number;
  /** The photo this one replaced; `revert` puts it back. */
  sourceUrl: string;
  originalUrl: string;
  url: string;
  ops: string[];
  status: 'applied' | 'reverted';
  createdAt: string;
}

export interface PhotoCleanupJob {
  jobId: string;
  status: 'queued' | 'running' | 'completed' | 'failed' | 'partial';
  ops: string[];
  photoScope: 'cover' | 'all';
  totalItems: number;
  completedItems: number;
  failedItems: number;
  lastError: string | null;
  variants: PhotoCleanupVariant[];
  createdAt: string;
  finishedAt: string | null;
}

// ─── Batch photo cleanup (remove background, white background, crop, square, shadow) ───

export class ListingPhotosResource {
  constructor(private http: HttpClient) {}

  /** Queue a cleanup. 402 plan_limit_reached when this month's photo edits are used up. */
  cleanup(body: PhotoCleanupRequest, opts: IdempotencyOpts = {}) {
    return this.http.request<PhotoCleanupStarted>({
      method: 'POST',
      path: '/v1/listings/photos/cleanup',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Progress, and every photo replaced so far. */
  getCleanup(jobId: string) {
    return this.http.request<PhotoCleanupJob>({
      method: 'GET',
      path: `/v1/listings/photos/cleanup/${encodeURIComponent(jobId)}`,
    });
  }

  /** Put back the photo a cleanup replaced. */
  revert(variantId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<PhotoCleanupVariant>({
      method: 'POST',
      path: `/v1/listings/photos/variants/${encodeURIComponent(variantId)}/revert`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
