import type { HttpClient, IdempotencyOpts } from './_shared.js';

/** What an assignment can be set on. Drafts are listings with status `draft`. */
export type AssignableEntity = 'listing' | 'inventory_item' | 'order' | 'return';

/** A teammate work can be assigned to: an active seat on the team. */
export interface AssignableMember {
  /** The team member id an assignment stores. */
  memberId: string;
  userId: string;
  name: string | null;
  email: string | null;
  role: string;
  /** Your own seat (false for the account owner, who holds none). */
  isMe: boolean;
}

export interface BulkAssign {
  /** Up to 500 record ids. */
  ids: string[];
  /** One teammate for every record, or null to unassign them all. Omit when `roundRobin` is set. */
  assigneeMemberId?: string | null;
  /** Deal the records out across these teammates in turn, starting with whoever has the fewest. */
  roundRobin?: string[];
}

export interface AssignResult {
  entity: AssignableEntity;
  /** Records whose assignee changed. */
  updated: number;
  /** Ids that are not yours (left alone). */
  notFound: string[];
  assignments: Array<{ id: string; assigneeMemberId: string | null }>;
}

export interface AssignOneResult {
  id: string;
  assigneeMemberId: string | null;
  /** False when the record already had that assignee. */
  changed: boolean;
}

const unknownEntity = (entity: never): never => {
  throw new Error(`unknown assignable entity: ${String(entity)}`);
};

// ─── Work assignment: who on the team works a listing, draft, item, order or return ───
// The lists filter by it: `listings.list({ assignee: 'me' })` (also 'none', 'any' or a member id).

export class WorkAssignmentResource {
  constructor(private http: HttpClient) {}

  /** The teammates work can be assigned to. Envelope: `{ members }`. */
  members() {
    return this.http.request<{ members: AssignableMember[] }>({ method: 'GET', path: '/v1/assignees' });
  }

  // One literal path per record kind (no lookup table): the v1 / SDK / MCP parity test reads the path text.

  /** Assign one record to a teammate, or unassign it (`null`). Returns `{ id, assigneeMemberId, changed }`. */
  assign(entity: AssignableEntity, id: string, assigneeMemberId: string | null, opts: IdempotencyOpts = {}) {
    const e = encodeURIComponent(id);
    const body = { assigneeMemberId };
    const idempotencyKey = opts.idempotencyKey;
    switch (entity) {
      case 'listing':
        return this.http.request<AssignOneResult>({ method: 'PATCH', path: `/v1/listings/${e}/assignee`, body, idempotencyKey });
      case 'inventory_item':
        return this.http.request<AssignOneResult>({ method: 'PATCH', path: `/v1/inventory/${e}/assignee`, body, idempotencyKey });
      case 'order':
        return this.http.request<AssignOneResult>({ method: 'PATCH', path: `/v1/orders/${e}/assignee`, body, idempotencyKey });
      case 'return':
        return this.http.request<AssignOneResult>({ method: 'PATCH', path: `/v1/returns/${e}/assignee`, body, idempotencyKey });
      default:
        return unknownEntity(entity);
    }
  }

  /** Assign many records to one teammate, round robin across several, or unassign them. */
  bulkAssign(entity: AssignableEntity, body: BulkAssign, opts: IdempotencyOpts = {}) {
    const idempotencyKey = opts.idempotencyKey;
    switch (entity) {
      case 'listing':
        return this.http.request<AssignResult>({ method: 'PATCH', path: '/v1/listings/assignee', body, idempotencyKey });
      case 'inventory_item':
        return this.http.request<AssignResult>({ method: 'PATCH', path: '/v1/inventory/assignee', body, idempotencyKey });
      case 'order':
        return this.http.request<AssignResult>({ method: 'PATCH', path: '/v1/orders/assignee', body, idempotencyKey });
      case 'return':
        return this.http.request<AssignResult>({ method: 'PATCH', path: '/v1/returns/assignee', body, idempotencyKey });
      default:
        return unknownEntity(entity);
    }
  }
}
