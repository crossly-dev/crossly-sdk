import type { HttpClient, JsonObject, IdempotencyOpts } from './_shared.js';

/** Where a proposal came from. */
export type ListingProposalSource = 'ai_bulk' | 'mcp' | 'workflow' | 'manual' | 'api';
/** `generating` while the AI writes it, `open` while any item waits for review, `closed` once none does. */
export type ListingProposalStatus = 'generating' | 'open' | 'closed' | 'failed';
export type ListingProposalItemStatus = 'pending' | 'applied' | 'rejected' | 'blocked' | 'failed';
/** The listing fields a proposal can change. */
export type ListingProposalField = 'title' | 'description' | 'price' | 'condition' | 'brand' | 'size' | 'colors' | 'tags';
/** What AI improve can write (`specifics` = brand, size and color). */
export type AiImproveField = 'title' | 'description' | 'specifics' | 'tags';

export interface ListingProposalItem {
  id: string;
  listingId: string;
  listingTitle: string | null;
  field: ListingProposalField;
  /** The listing's value when it was proposed. */
  before: unknown;
  /** The proposed value. */
  after: unknown;
  status: ListingProposalItemStatus;
  /** Why it is blocked or failed. */
  reason: string | null;
  /** The change set that applied it (undo with listingRevisions.revertChangeSet). */
  changeSetId: string | null;
  decidedAt: string | null;
}

export interface ListingProposal {
  id: string;
  source: ListingProposalSource;
  status: ListingProposalStatus;
  label: string | null;
  fields: AiImproveField[];
  instructions: string | null;
  error: string | null;
  listingCount: number;
  counts: Record<ListingProposalItemStatus, number> & { total: number };
  createdBy: { kind: string; id: string | null };
  workflowId: string | null;
  createdAt: string;
  updatedAt: string;
  /** Present on a single proposal (create, get, reject, regenerate). */
  items?: ListingProposalItem[];
}

export type CreateListingProposalInput =
  | { listingIds: string[]; generate: { fields: AiImproveField[]; instructions?: string }; label?: string }
  | { items: Array<{ listingId: string; field: ListingProposalField; after: unknown }>; label?: string }
  /** A bulk-update rows body ({ id, fields }) to stage instead of write; "set" ops only. */
  | { rows: Array<{ id: string; fields: Record<string, unknown> }>; label?: string };

export interface ListingProposalListOptions {
  status?: 'open' | 'closed' | 'all';
  source?: ListingProposalSource;
  /** 1-100, default 50. */
  limit?: number;
  /** The previous page's `meta.nextBefore`. */
  before?: string;
}

function queryOf(opts: object): Record<string, string> | undefined {
  const query: Record<string, string> = {};
  for (const [k, v] of Object.entries(opts)) if (v !== undefined && v !== null) query[k] = String(v);
  return Object.keys(query).length > 0 ? query : undefined;
}

const base = (id: string) => `/v1/listings/proposals/${encodeURIComponent(id)}`;

// ─── Listing proposals ──────────────────────────────────────────────────────
//
// Staged listing changes the seller approves or rejects one by one: bulk AI improve (titles, descriptions, item
// specifics, tags), an agent's or a script's staged values, a workflow's approval step. Nothing reaches a listing
// until it is applied; applying pushes it to the marketplaces as one undoable change set.

export class ListingProposalsResource {
  constructor(private http: HttpClient) {}

  /** The store's proposals, newest first. Envelope: `{ data: ListingProposal[], meta?: { nextBefore } }`. */
  list(opts: ListingProposalListOptions = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/listings/proposals', query: queryOf(opts) });
  }

  /** One proposal with its items (poll while `status` is `generating`). Envelope: `{ data: ListingProposal }`. */
  get(proposalId: string) {
    return this.http.request<JsonObject>({ method: 'GET', path: base(proposalId) });
  }

  /**
   * Propose changes: AI improve (`{ listingIds, generate }`, answered 202 while the AI writes), staged values
   * (`{ items }`) or a bulk-update rows body (`{ rows }`). Envelope: `{ data: ListingProposal }`.
   */
  create(body: CreateListingProposalInput, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/listings/proposals',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /**
   * Approve: write `itemIds` (or every pending item with `all: true`) to the listings and the marketplaces. Envelope:
   * `{ data: { proposal, applied, blocked, failed, changeSetId } }`.
   */
  apply(proposalId: string, body: { itemIds: string[] } | { all: true }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `${base(proposalId)}/apply`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Reject `itemIds` (none = every pending item). Envelope: `{ data: ListingProposal }`. */
  reject(proposalId: string, body: { itemIds?: string[] } = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `${base(proposalId)}/reject`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** The AI writes `itemIds` (none = every pending one) again with `instructions`. Envelope: `{ data: ListingProposal }`. */
  regenerate(proposalId: string, body: { instructions: string; itemIds?: string[] }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `${base(proposalId)}/regenerate`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
