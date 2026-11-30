import type { HttpClient, JsonObject, IdempotencyOpts } from './_shared.js';

/** Who made a change. `member` is a teammate in the owner's account; `api` / `mcp` an app's token. */
export type RevisionActorKind = 'user' | 'member' | 'workflow' | 'ai' | 'api' | 'mcp' | 'system';

/** Which tool a change set came from. `revert` is an undo, `restore` a listing put back to an earlier version. */
export type ChangeSetSource =
  | 'editor'
  | 'bulk_edit'
  | 'grid'
  | 'ai_improve'
  | 'repricer'
  | 'workflow'
  | 'api'
  | 'mcp'
  | 'restore'
  | 'revert';

/** The listing fields a revision records. */
export type RevisionField =
  | 'title'
  | 'description'
  | 'price'
  | 'quantity'
  | 'condition'
  | 'brand'
  | 'size'
  | 'color'
  | 'tags'
  | 'sku'
  | 'images'
  | 'category';

export type RevisionValue = string | number | boolean | null | string[] | { [k: string]: unknown };

export interface ListingRevision {
  id: string;
  listingId: string;
  changeSetId: string;
  source: ChangeSetSource;
  label: string | null;
  actor: { kind: RevisionActorKind; id: string | null };
  /** `{ field: { from, to } }`, full values. */
  diff: Partial<Record<RevisionField, { from: RevisionValue; to: RevisionValue }>>;
  createdAt: string;
  /** When its change set was undone; null while it stands. */
  revertedAt: string | null;
}

export interface ListingChangeSet {
  id: string;
  source: ChangeSetSource;
  label: string | null;
  rowCount: number;
  fields: RevisionField[];
  actor: { kind: RevisionActorKind; id: string | null };
  createdAt: string;
  revertedAt: string | null;
  revertedByChangeSetId: string | null;
  revertsChangeSetId: string | null;
  sample: Array<{ listingId: string; title: string | null }>;
}

/** The result of an undo or a restore. */
export interface ListingRevertResult {
  /** The change set that recorded the undo / restore (itself undoable). */
  changeSetId: string | null;
  reverted: number;
  /** Fields left alone because they were edited again after the change set. */
  skipped: Array<{ listingId: string; field: RevisionField }>;
  /** The tracked marketplace push, when the undo went out as one bulk job. */
  bulkJobId: string | null;
}

export interface RevisionListOptions {
  /** 1-200, default 50. */
  limit?: number;
  /** The previous page's `meta.nextBefore`. */
  before?: string;
}

export interface ChangeSetListOptions extends RevisionListOptions {
  source?: ChangeSetSource;
}

function queryOf(opts: object): Record<string, string> | undefined {
  const query: Record<string, string> = {};
  for (const [k, v] of Object.entries(opts)) if (v !== undefined && v !== null) query[k] = String(v);
  return Object.keys(query).length > 0 ? query : undefined;
}

// ─── Listing revisions ──────────────────────────────────────────────────────
//
// Every edit to a listing (editor save, bulk edit, workflow, API call) is recorded as a revision inside a change
// set. Read a listing's history, list the store's change sets, undo one (fields edited again since are left alone),
// or restore a listing to how it was before a revision. Kept 90 days.

export class ListingRevisionsResource {
  constructor(private http: HttpClient) {}

  /** A listing's revisions, newest first. Envelope: `{ data: ListingRevision[], meta?: { nextBefore } }`. */
  list(listingId: string, opts: RevisionListOptions = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/listings/${encodeURIComponent(listingId)}/revisions`,
      query: queryOf(opts),
    });
  }

  /** Put a listing back to how it was before `revisionId`. Envelope: `{ data: ListingRevertResult }`. */
  restore(listingId: string, revisionId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/listings/${encodeURIComponent(listingId)}/revisions/${encodeURIComponent(revisionId)}/restore`,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** The store's change sets, newest first. Envelope: `{ data: ListingChangeSet[], meta?: { nextBefore } }`. */
  listChangeSets(opts: ChangeSetListOptions = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/listings/change-sets', query: queryOf(opts) });
  }

  /** One change set with its revisions. Envelope: `{ data: { changeSet, revisions } }`. */
  getChangeSet(changeSetId: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/listings/change-sets/${encodeURIComponent(changeSetId)}`,
    });
  }

  /**
   * Undo a change set. Envelope: `{ data: ListingRevertResult }`. 409 `change_set_already_reverted`; 400
   * `change_set_nothing_to_revert` / `change_set_revert_too_large`.
   */
  revertChangeSet(changeSetId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/listings/change-sets/${encodeURIComponent(changeSetId)}/revert`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
