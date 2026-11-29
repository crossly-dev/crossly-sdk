/**
 * Team: invitations, members, and (spec SC5) who staffs which store with which permissions. `/v1/team/*`.
 */
import type { HttpClient, IdempotencyOpts, JsonObject } from './_shared.js';

export class TeamResource {
  constructor(private http: HttpClient) {}

  /** List pending invitations + active members on this user's team. */
  list() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/team' });
  }
  /** Mint a team invitation. Response carries a one-time `acceptUrl`. */
  invite(body: { inviteeEmail: string; role?: 'va' | 'admin'; scopes: string[] }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/team/invite',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Accept a pending team invitation by raw token. */
  accept(token: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/team/accept',
      body: { token },
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Revoke a pending invitation OR an active team member (exactly one of the two ids). */
  revoke(body: { invitationId?: string; memberId?: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/team/revoke',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Walk off every team this user is a member of. */
  leave(opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/team/leave',
      body: {},
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Update a team member's scopes (owner only). */
  updateMemberScopes(memberId: string, scopes: string[], opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PATCH',
      path: `/v1/team/${encodeURIComponent(memberId)}`,
      body: { scopes },
      idempotencyKey: opts.idempotencyKey,
    });
  }

  // ── Per store (spec SC5): who staffs which store, with which permissions ──

  /** Team members with the stores each staffs. Filters: q, store (an id: that store's members, each with only that
   *  store's access; `all`; `any` = the whole business; omitted = the client's X-Storefront-Id store, else every
   *  store), role (preset id, `custom`, `account_admin`), permission, status (`active`|`no_stores`), lastActive (`7d`|`30d`|`90d`|`over_90d`|`never`),
   *  sort (`name`|`added`|`last_active`), page, pageSize. Envelope `{ data, pagination }`. */
  listMembers(query: TeamMemberQuery = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/team/members', query: { ...query } });
  }
  /** Invitations with the stores each adds the person to. status defaults to `pending`. store as listMembers: an id
   *  lists the invitations reaching that store (its own, all-stores and account-wide ones). */
  listInvites(query: TeamInviteQuery = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/team/invites', query: { ...query } });
  }
  /** The stores whose team you may see, invite to and manage. */
  stores() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/team/stores' });
  }
  /** One member: added, last active, the stores they staff and what can be added. */
  getMember(memberId: string) {
    return this.http.request<JsonObject>({ method: 'GET', path: `/v1/team/members/${encodeURIComponent(memberId)}` });
  }
  /** A member's permissions and limits in one store (`all` = all current and future stores). */
  getStoreAccess(memberId: string, store: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/team/members/${encodeURIComponent(memberId)}/stores/${encodeURIComponent(store)}`,
    });
  }
  /** Invite someone to stores, each with its permissions (catalog ids) and limits. One-time `acceptUrl`. */
  inviteToStores(body: { inviteeEmail: string; stores: TeamStoreGrantInput[] }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/team/invites', body, idempotencyKey: opts.idempotencyKey });
  }
  /** Add a member to a store with its permissions. */
  addToStore(memberId: string, body: TeamStoreGrantInput, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/team/members/${encodeURIComponent(memberId)}/stores`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Set a member's permissions and limits in one store. Never above your own level when you are a teammate. */
  setStoreAccess(memberId: string, store: string, body: Omit<TeamStoreGrantInput, 'store'>, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PUT',
      path: `/v1/team/members/${encodeURIComponent(memberId)}/stores/${encodeURIComponent(store)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Remove a member from one store (their other stores stay). */
  removeFromStore(memberId: string, store: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/team/members/${encodeURIComponent(memberId)}/stores/${encodeURIComponent(store)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}

export interface TeamStoreGrantInput {
  /** A store id, or `all` for all current and future stores (owner only). */
  store: string;
  /** Permission ids from the store permission catalog (`listings.create`, `orders.refund`, …). */
  permissions: string[];
  limits?: {
    refundCapCents?: number | null;
    discountCapPct?: number | null;
    adSpendCapCents?: number | null;
    marketplaces?: string[] | null;
  };
}

export interface TeamMemberQuery {
  q?: string;
  store?: string;
  role?: string;
  permission?: string;
  status?: 'active' | 'no_stores';
  lastActive?: '7d' | '30d' | '90d' | 'over_90d' | 'never';
  sort?: 'name' | 'added' | 'last_active';
  page?: number;
  pageSize?: number;
}

export interface TeamInviteQuery {
  q?: string;
  store?: string;
  status?: 'pending' | 'expired' | 'accepted' | 'revoked' | 'all';
  sort?: 'newest' | 'oldest' | 'email' | 'expires';
  page?: number;
  pageSize?: number;
}
