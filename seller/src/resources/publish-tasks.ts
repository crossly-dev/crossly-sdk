import type { HttpClient, IdempotencyOpts, JsonObject } from './_shared.js';

/** The Publishing queue's tabs. */
export type PublishTaskState = 'active' | 'failed' | 'done';

export interface PublishTaskListParams {
  /** Default `active`. */
  state?: PublishTaskState;
  /** 1-100, default 50. */
  limit?: number;
  /** `meta.nextCursor` of the previous page. */
  cursor?: string;
  /** Narrow to one marketplace (`ebay`, `poshmark`...). */
  platform?: string;
  /** Narrow to one listing. */
  listingId?: string;
  /** `failedAt` (with `state: 'failed'`): by the time each task failed, newest first. Default: by planning time. */
  order?: 'createdAt' | 'failedAt';
  /** With `order: 'failedAt'`: only tasks that failed at or after this ISO 8601 time. */
  failedSince?: string;
}

export interface PublishTaskRetryBody {
  /** 1-200 task ids from `list` (state `failed`). */
  taskIds: string[];
  /** Accept the marketplace's over-quota fee (eBay's free tier) for this retry. */
  confirmOverFreeQuota?: boolean;
}

// ─── Publishing queue ───────────────────────────────────────────────────────
//
// One task per listing × marketplace of a crosspost / update / delist / relist job in the last 30 days. A failed task
// carries the marketplace's error in plain words (`failure`) next to what was sent (`sent`); retry it, or discard it.

export class PublishTasksResource {
  constructor(private http: HttpClient) {}

  /** Envelope: `{ data: PublishTask[], meta: { counts: { active, failed, done }, nextCursor } }`. */
  list(params: PublishTaskListParams = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/listings/publish-tasks',
      query: params,
    });
  }

  /** `{ data: { retried: [{ taskId, bulkJobId }], skipped: [{ taskId, reason }] } }`. */
  retry(body: PublishTaskRetryBody, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/listings/publish-tasks/retry',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /**
   * Progress of one bulk job: the `bulkJobId` a retry (or any bulk listing action) answered with.
   * `{ data: { id, type, status, totalItems, completedItems, failedItems, lastError, createdAt, startedAt,
   * finishedAt } }`; `status` is `queued`, `running`, `completed`, `failed` or `partial`. 404 when it is not yours.
   */
  getBulkJob(bulkJobId: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/bulk-jobs/${encodeURIComponent(bulkJobId)}`,
    });
  }

  /** Take a failed task off the queue without sending anything. 409 when it is not failed any more. */
  discard(taskId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/listings/publish-tasks/${encodeURIComponent(taskId)}/discard`,
      body: {},
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
