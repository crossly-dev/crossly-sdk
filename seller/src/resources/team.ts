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

  // ── Saved custom roles (reusable permission sets a store grant can follow) ──

  /** The business's saved roles, each with how many store grants follow it. */
  listRoles(query: { page?: number; pageSize?: number } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/team/roles', query: { ...query } });
  }
  /** One saved role with the store grants following it. */
  getRole(roleId: string) {
    return this.http.request<JsonObject>({ method: 'GET', path: `/v1/team/roles/${encodeURIComponent(roleId)}` });
  }
  /** Save a custom role (owner only). Pass its id as `roleId` on a store grant to follow it. */
  createRole(body: TeamRoleInput, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/team/roles', body, idempotencyKey: opts.idempotencyKey });
  }
  /** Change a saved role (owner only); a permission change reaches every store grant following it. */
  updateRole(roleId: string, body: Partial<TeamRoleInput>, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PATCH',
      path: `/v1/team/roles/${encodeURIComponent(roleId)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Delete a saved role (owner only); grants following it keep what they hold, as custom grants. */
  deleteRole(roleId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/team/roles/${encodeURIComponent(roleId)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  // ── Governance: two-step sign-in for teammates, access windows, working hours (owner only) ──

  /** The two-step sign-in rule, with which teammates have a second factor. */
  getSecurityPolicy() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/team/security' });
  }
  /** Require (or stop requiring) two-step sign-in of every teammate. Teammates without it are refused until set up. */
  updateSecurityPolicy(body: { requireTwoFactor: boolean }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({ method: 'PATCH', path: '/v1/team/security', body, idempotencyKey: opts.idempotencyKey });
  }
  /** A teammate's access window and working hours (`memberId` = the team member row id). */
  getMemberGovernance(memberId: string) {
    return this.http.request<JsonObject>({ method: 'GET', path: `/v1/team/members/${encodeURIComponent(memberId)}/governance` });
  }
  /** Set or clear a teammate's access window and/or working hours; null clears either. */
  updateMemberGovernance(memberId: string, body: TeamMemberGovernanceInput, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PATCH',
      path: `/v1/team/members/${encodeURIComponent(memberId)}/governance`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  // ── Alert routing: who gets each alert group of a store ──

  /** Every alert group of a store with who gets it, and the teammates who may be picked. No store = the token's. */
  getAlertRouting(storefrontId?: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/team/alert-routing',
      query: storefrontId ? { storefrontId } : {},
    });
  }
  /** Set who gets one group's alerts in a store: teammates, whether the owner still does, channels they never get. */
  updateAlertRouting(body: TeamAlertRoutingInput, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({ method: 'PATCH', path: '/v1/team/alert-routing', body, idempotencyKey: opts.idempotencyKey });
  }
}

export interface TeamAlertRoutingInput {
  storefrontId?: string;
  /** sales | listings | accounts | automations | vault | business | rentals | growth. */
  group: string;
  memberUserIds: string[];
  includeOwner?: boolean;
  channels?: { email?: boolean; push?: boolean; inApp?: boolean };
}

export interface TeamWorkingHoursInput {
  /** IANA time zone, e.g. "America/New_York". */
  tz: string;
  /** Days a window starts on: 0 = Sunday … 6 = Saturday. */
  days: number[];
  /** "HH:MM", 24-hour. */
  start: string;
  /** "HH:MM", 24-hour; before `start` = an overnight window. */
  end: string;
}

export interface TeamMemberGovernanceInput {
  /** ISO 8601 end of their access, in the future; null = no end date. */
  accessExpiresAt?: string | null;
  /** When they may work; null = any time. */
  workingHours?: TeamWorkingHoursInput | null;
}

export interface TeamRoleInput {
  /** Unique in the business (any case), and not a preset's name. Up to 60 characters. */
  name: string;
  description?: string | null;
  /** Permission ids from the store permission catalog, at least one. */
  permissions: string[];
}

export interface TeamStoreGrantInput {
  /** A store id, or `all` for all current and future stores (owner only). */
  store: string;
  /**
   * Permission ids from the store permission catalog (`listings.create`, `orders.refund`, …). With `roleId`, the
   * role's permissions are always held and these add to them; without it, at least one.
   */
  permissions: string[];
  /** A saved role to follow (`listRoles`): its later edits reach this grant. null = a custom grant. */
  roleId?: string | null;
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
