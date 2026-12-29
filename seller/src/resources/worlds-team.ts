import type { HttpClient } from './_shared.js';
import type {
  CreateWorldExperiencePlaceCollabSaveResponse,
  CreateWorldExperiencePlaceCollabSaveResponseData,
  CreateWorldExperiencePlaceCollabScriptCommitResponse,
  CreateWorldExperiencePlaceCollabScriptCommitResponseData,
} from '../generated/api-types.js';

// ─── Crossly Carnival Team Create: collaborators, live co-editing, splits ───
//
// What Studio's Collaboration panel does, for CI and agents (docs/creator/04
// §8): invite collaborators by Crossly handle with one of six roles (the owner
// is implicit), read the activity history and revert a change, set revenue
// splits, and co-edit a place — read the shared session, send ordered
// operations, save it into the draft, and edit scripts through your own
// per-person drafts committed with a three-way merge.
//
// Every write is checked server-side against your role on the experience
// (Owner, Admin, Editor, Scripter, Builder, Tester, Analyst). Live editors use
// the realtime channel instead of polling ops: wss /api/v1/realtime/studio/:placeId
// with subprotocol `crossly-realtime.studio.v1` (see `studioRealtimeUrl`).
// Scopes: worlds:read, worlds:write, worlds:monetize (splits).

export type WorldsTeamRole = 'owner' | 'admin' | 'editor' | 'scripter' | 'builder' | 'tester' | 'analyst';
export type WorldsCollaboratorRole = Exclude<WorldsTeamRole, 'owner'>;

export interface WorldsTeamMember {
  userId: string;
  handle: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  role: WorldsTeamRole;
  status: 'invited' | 'active';
  invitedAt: string | null;
  acceptedAt: string | null;
}

export interface WorldsTeam {
  you: { role: WorldsTeamRole; permissions: string[] };
  owner: WorldsTeamMember;
  collaborators: WorldsTeamMember[];
  /** Collaborators the owner's plan allows per experience (null = unlimited). */
  limit: { max: number | null; used: number };
}

export interface WorldsPersonRef {
  userId: string;
  handle: string | null;
  displayName: string | null;
}

export interface WorldsCollaboration {
  experience: { id: string; name: string; slug: string; iconUrl: string | null } & Record<string, unknown>;
  role: WorldsCollaboratorRole;
  status: 'invited' | 'active';
  invitedBy: WorldsPersonRef | null;
  invitedAt: string;
}

export interface WorldsActivity {
  id: string;
  placeId: string | null;
  actor: WorldsPersonRef | null;
  via: 'studio' | 'api' | 'mcp' | 'cli' | 'system' | 'assistant' | 'package';
  action: string;
  summary: string;
  targets: string[];
  seqFrom: number | null;
  seqTo: number | null;
  revertible: boolean;
  revertedAt: string | null;
  revertedBy: string | null;
  createdAt: string;
}

export interface WorldsRevert {
  activity: WorldsActivity;
  applied: number;
  rejected: Array<{ index: number; reason: string; message: string }>;
}

export interface WorldsSplitVersion {
  version: number;
  shares: Array<WorldsPersonRef & { bps: number }>;
  effectiveAt: string;
  announcedAt: string;
}

export interface WorldsSplits {
  current: WorldsSplitVersion;
  scheduled: WorldsSplitVersion | null;
  history: WorldsSplitVersion[];
}

/** A subtree carried by an insert: place JSON plus the ids every editor will use. */
export interface WorldsCollabNode {
  id: string;
  class: string;
  name?: string;
  props?: Record<string, unknown>;
  attributes?: Record<string, unknown>;
  tags?: string[];
  children?: WorldsCollabNode[];
}

/** One ordered operation on a place's instance tree (positions are "after sibling", null = first). */
export type WorldsCollabOp =
  | { t: 'insert'; parent: string; after: string | null; node: WorldsCollabNode }
  | { t: 'delete'; id: string }
  | { t: 'move'; id: string; parent: string; after: string | null }
  | { t: 'prop'; id: string; key: string; value?: unknown }
  | { t: 'attr'; id: string; key: string; value?: unknown }
  | { t: 'name'; id: string; name: string; named?: boolean }
  | { t: 'tags'; id: string; tags: string[] }
  | { t: 'world'; key: 'name' | 'maxPlayers' | 'tickRate'; value?: unknown };

/** The editor document: a flat node map keyed by the ids all editors share. */
export interface WorldsCollabDoc {
  world: { name: string; maxPlayers?: number; tickRate?: number };
  nodes: Record<string, { id: string; class: string; name: string; named: boolean; props: Record<string, unknown>; attributes: Record<string, unknown>; tags: string[]; children: string[]; parent: string | null; service: string; isService: boolean }>;
  roots: string[];
  files?: Array<{ path: string; text: string }>;
}

export interface WorldsCollabSession {
  epoch: number;
  seq: number;
  doc: WorldsCollabDoc;
  draftRevision: number;
  you: { role: WorldsTeamRole; permissions: string[] };
}

export interface WorldsOpsFrame {
  type: 'ops';
  epoch: number;
  from: string;
  batch: string;
  seqFrom: number;
  ops: WorldsCollabOp[];
  by: { userId: string; name: string } | null;
}

export interface WorldsOpsSince {
  epoch: number;
  seq: number;
  frames: WorldsOpsFrame[];
}

export interface WorldsOpsAck {
  type: 'ack';
  batch: string;
  seqFrom: number | null;
  applied: number;
  rejected: Array<{ index: number; reason: string; message: string }>;
  seq: number;
}

export type WorldsCollabSaved = CreateWorldExperiencePlaceCollabSaveResponseData;

export interface WorldsScriptDraft {
  nodeId: string;
  path: string;
  baseSource: string;
  source: string;
  baseSeq: number;
  currentSource: string;
  /** The script changed since your draft started: committing will three-way merge. */
  stale: boolean;
  updatedAt: string;
}

export type WorldsScriptCommit = CreateWorldExperiencePlaceCollabScriptCommitResponseData;

export interface WorldsCursorList<T> {
  data: T[];
  pagination?: { limit?: number; nextCursor?: string | null; hasMore?: boolean };
}

/** A page of activity (named: the v1 parity scanner reads the request generic). */
export type WorldsActivityPage = WorldsCursorList<WorldsActivity>;

const e = encodeURIComponent;

/** The realtime co-editing URL for a place (offer subprotocol `crossly-realtime.studio.v1`). */
export function studioRealtimeUrl(apiBase: string, placeId: string): string {
  // Trailing slashes are cut with a loop, not /\/+$/: that pattern backtracks quadratically on a long run of
  // slashes that does not end the string, and apiBase is caller input.
  let end = apiBase.length;
  while (end > 0 && apiBase.charCodeAt(end - 1) === 47) end--;
  return `${apiBase.slice(0, end).replace(/^http/, 'ws')}/api/v1/realtime/studio/${e(placeId)}`;
}

export class WorldsTeamResource {
  constructor(private readonly http: HttpClient) {}

  // ── Collaborators ─────────────────────────────────────────────────

  /** Owner, collaborators (invited and active), your role and permissions, and the plan's collaborator limit. */
  team(id: string) {
    return this.http.request<{ data: WorldsTeam }>({ method: 'GET', path: `/v1/worlds/experiences/${e(id)}/team` });
  }

  /** Invite a collaborator by Crossly handle. Owner/Admin only; only the owner may invite an admin. */
  invite(id: string, input: { handle: string; role: WorldsCollaboratorRole }, opts: { idempotencyKey?: string } = {}) {
    return this.http.request<{ data: WorldsTeamMember }>({ method: 'POST', path: `/v1/worlds/experiences/${e(id)}/collaborators`, body: input, idempotencyKey: opts.idempotencyKey });
  }

  /** Change a collaborator's role. */
  setRole(id: string, userId: string, role: WorldsCollaboratorRole) {
    return this.http.request<{ data: WorldsTeamMember }>({ method: 'PATCH', path: `/v1/worlds/experiences/${e(id)}/collaborators/${e(userId)}`, body: { role } });
  }

  /** Remove a collaborator (or yourself, to leave the experience). */
  remove(id: string, userId: string) {
    return this.http.request<{ data: { removed: true } }>({ method: 'DELETE', path: `/v1/worlds/experiences/${e(id)}/collaborators/${e(userId)}` });
  }

  /** Experiences you collaborate on, and invitations waiting for you. */
  collaborations() {
    return this.http.request<{ data: WorldsCollaboration[] }>({ method: 'GET', path: '/v1/worlds/collaborations' });
  }

  acceptInvite(id: string) {
    return this.http.request<{ data: WorldsCollaboration }>({ method: 'POST', path: `/v1/worlds/collaborations/${e(id)}/accept`, body: {} });
  }

  declineInvite(id: string) {
    return this.http.request<{ data: { declined: true } }>({ method: 'POST', path: `/v1/worlds/collaborations/${e(id)}/decline`, body: {} });
  }

  // ── Activity ──────────────────────────────────────────────────────

  /** Who changed what, newest first. */
  activity(id: string, opts: { cursor?: string; limit?: number; placeId?: string } = {}) {
    return this.http.request<WorldsActivityPage>({ method: 'GET', path: `/v1/worlds/experiences/${e(id)}/activity`, query: opts });
  }

  /** Revert an instance-level change (applies its inverse as a new change; parts that no longer apply are reported). */
  revert(id: string, activityId: string) {
    return this.http.request<{ data: WorldsRevert }>({ method: 'POST', path: `/v1/worlds/experiences/${e(id)}/activity/${e(activityId)}/revert`, body: {} });
  }

  // ── Revenue splits ────────────────────────────────────────────────

  /** The split in force, the one scheduled for next period, and earlier versions. */
  splits(id: string) {
    return this.http.request<{ data: WorldsSplits }>({ method: 'GET', path: `/v1/worlds/experiences/${e(id)}/splits` });
  }

  /**
   * Owner only. Basis points summing to 10000 across the owner and active
   * collaborators; divides the creator share (never changes the 70% total);
   * takes effect at the start of next month, and everyone is notified.
   */
  setSplits(id: string, shares: Array<{ userId: string; bps: number }>) {
    return this.http.request<{ data: WorldsSplits }>({ method: 'PUT', path: `/v1/worlds/experiences/${e(id)}/splits`, body: { shares } });
  }

  // ── Co-editing a place ────────────────────────────────────────────

  /** The shared editing session: document with shared node ids, its op sequence, your role. */
  session(id: string, placeId: string) {
    return this.http.request<{ data: WorldsCollabSession }>({ method: 'GET', path: `/v1/worlds/experiences/${e(id)}/places/${e(placeId)}/collab` });
  }

  /** Ops after `since` (409 resync when they were pruned: read the session again). */
  opsSince(id: string, placeId: string, since: number) {
    return this.http.request<{ data: WorldsOpsSince }>({ method: 'GET', path: `/v1/worlds/experiences/${e(id)}/places/${e(placeId)}/collab/ops`, query: { since } });
  }

  /** Send a batch of ops; the server orders them and reports which applied (others are rejected with a reason). */
  sendOps(id: string, placeId: string, input: { baseSeq: number; ops: WorldsCollabOp[]; batch?: string }) {
    return this.http.request<{ data: WorldsOpsAck }>({ method: 'POST', path: `/v1/worlds/experiences/${e(id)}/places/${e(placeId)}/collab/ops`, body: input, timeoutMs: 120_000 });
  }

  /** Flush the session into the place draft now (publishing and cloud tests read the draft). */
  save(id: string, placeId: string) {
    return this.http.request<CreateWorldExperiencePlaceCollabSaveResponse>({ method: 'POST', path: `/v1/worlds/experiences/${e(id)}/places/${e(placeId)}/collab/save`, body: {} });
  }

  /** Your script drafts on this place. */
  scriptDrafts(id: string, placeId: string) {
    return this.http.request<{ data: WorldsScriptDraft[] }>({ method: 'GET', path: `/v1/worlds/experiences/${e(id)}/places/${e(placeId)}/collab/scripts` });
  }

  /** Save your draft of a script (started from the script's current source the first time). */
  saveScriptDraft(id: string, placeId: string, nodeId: string, source: string) {
    return this.http.request<{ data: WorldsScriptDraft }>({ method: 'PUT', path: `/v1/worlds/experiences/${e(id)}/places/${e(placeId)}/collab/scripts/${e(nodeId)}`, body: { source } });
  }

  /**
   * Commit your draft into the place. If the script changed since your draft
   * started it is three-way merged; a conflict is a 409 whose details carry
   * `merged` (with conflict markers), `conflicts` and `theirs` — resolve and
   * commit again with `baseSource` = theirs.
   */
  commitScript(id: string, placeId: string, nodeId: string, input: { source?: string; baseSource?: string } = {}) {
    return this.http.request<CreateWorldExperiencePlaceCollabScriptCommitResponse>({ method: 'POST', path: `/v1/worlds/experiences/${e(id)}/places/${e(placeId)}/collab/scripts/${e(nodeId)}/commit`, body: input });
  }

  discardScriptDraft(id: string, placeId: string, nodeId: string) {
    return this.http.request<{ data: { discarded: true } }>({ method: 'DELETE', path: `/v1/worlds/experiences/${e(id)}/places/${e(placeId)}/collab/scripts/${e(nodeId)}` });
  }
}
