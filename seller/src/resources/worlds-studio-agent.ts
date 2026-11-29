import type { HttpClient } from './_shared.js';
import type {
  CreateWorldExperiencePlaceStudioPlaytestResponse,
  CreateWorldExperiencePlaceStudioPlaytestResponseData,
  CreateWorldExperiencePlaceStudioPlaytestStopResponse,
  CreateWorldExperiencePlaceStudioPublishResponse,
  CreateWorldExperiencePlaceStudioPublishResponseData,
  GetWorldExperiencePlaceStudioFindResponse,
  GetWorldExperiencePlaceStudioFindResponseData,
  GetWorldExperiencePlaceStudioOutputResponse,
  GetWorldExperiencePlaceStudioOutputResponseDataLines,
  GetWorldStudioClassResponse,
} from '../generated/api-types.js';

// ─── Carnival Studio for agents (the Studio MCP surface) ─────────────
//
// Build a game end to end from code or an AI agent (docs/creator/04 §11): read
// the place's live instance tree by dotted path ("Workspace.Lobby.Door"), edit
// it in batches, write scripts as drafts and commit them with a three-way
// merge, run the publish checks, start a cloud test and read its Output, and
// prepare a publish. Everything goes through the place's Team Create session:
// people with the place open in Carnival Studio watch the edits land, and each
// `edits` call is ONE activity entry ("Agent via API/MCP") that reverts as one
// undo step (`worldsTeam.revert(experienceId, activityId)`).
//
// Guardrails: edits cannot change script source (use writeScript +
// commitScript), shop-object listing bindings or experience settings; publish
// only PREPARES (the person submits, or `worldsStudio.submitPublish` with
// worlds:publish); the money review is never acknowledged here.
// Scopes: worlds:read (reads, problems, output), worlds:write (edits, scripts,
// assets, playtests), worlds:publish (publish prep).

export type StudioEdit =
  | { op: 'set'; path: string; props?: Record<string, unknown>; attributes?: Record<string, unknown>; name?: string; tags?: string[] }
  | { op: 'insert'; parentPath: string; class: string; name?: string; props?: Record<string, unknown>; attributes?: Record<string, unknown>; tags?: string[]; children?: StudioNodeJson[] }
  | { op: 'move'; path: string; parentPath: string; afterPath?: string | null }
  | { op: 'delete'; path: string };

export interface StudioNodeJson {
  class: string;
  name?: string;
  props?: Record<string, unknown>;
  attributes?: Record<string, unknown>;
  tags?: string[];
  children?: StudioNodeJson[];
}

export interface StudioTreeNode {
  path: string;
  id: string;
  class: string;
  name: string;
  hiddenChildren: number;
  children?: StudioTreeNode[];
  sourceChars?: number;
  tags?: string[];
}

export interface StudioTree {
  seq: number;
  role: string;
  root: string | null;
  depth: number;
  nodes: StudioTreeNode[];
  truncated: boolean;
  total: number;
}

export interface StudioInstance {
  seq: number;
  path: string;
  id: string;
  class: string;
  name: string;
  parent: string | null;
  service: string;
  isService: boolean;
  props: Record<string, unknown>;
  attributes: Record<string, unknown>;
  tags: string[];
  children: Array<{ name: string; class: string }>;
}

export interface StudioClassProp {
  name: string;
  type: string;
  values?: string[];
  refClass?: string;
  max?: number;
  default?: unknown;
  declaredBy?: string;
  encoding?: string;
}

export interface StudioLint {
  rule: string;
  severity: 'error' | 'warning';
  message: string;
  line: number;
  column: number;
  fix?: string;
}

export interface StudioEditResult {
  type: 'ack';
  batch: string;
  seqFrom: number;
  applied: number;
  rejected: Array<{ index: number; reason: string; message: string }>;
  seq: number;
  activityId: string | null;
  duplicate: boolean;
  partial: boolean;
  inserted: Array<{ index: number; path: string }>;
  summaries: string[];
}

export interface StudioScript {
  seq: number;
  path: string;
  nodeId: string;
  class: string;
  context: 'server' | 'client' | 'module';
  source: string;
  lint: StudioLint[];
  draft: { source: string; baseSource: string; stale: boolean; updatedAt: string; lint: StudioLint[] } | null;
}

export interface StudioSnapshot {
  seq: number;
  view: 'top' | 'front';
  svg: string;
  parts: number;
  bounds: { min: [number, number, number]; max: [number, number, number] } | null;
  floating: string[];
  spawns: string[];
  truncated: boolean;
}

export type StudioOutputLine = GetWorldExperiencePlaceStudioOutputResponseDataLines;

export interface StudioProblems {
  seq: number;
  blocking: number;
  warnings: number;
  problems: Array<{ id: string; severity: 'error' | 'warning'; source: string; message: string; fix?: string; path?: string; rule?: string; line?: number; column?: number }>;
  budgets: unknown;
  sells: boolean;
  publishable: boolean;
}

export interface StudioPublishInput {
  notes?: string;
  details?: { name?: string; description?: string; genre?: string; tags?: string[]; maxPlayers?: number; devices?: string[] };
  ratingAnswers?: Record<string, unknown>;
  access?: 'private' | 'friends' | 'unlisted' | 'public';
}

export type StudioFound = GetWorldExperiencePlaceStudioFindResponseData;

export interface StudioDraftSaved {
  path: string;
  nodeId: string;
  saved: true;
  stale: boolean;
  lint: StudioLint[];
  diff: Array<{ op: ' ' | '+' | '-'; text: string }>;
}

export type StudioPlaytest = CreateWorldExperiencePlaceStudioPlaytestResponseData;

export type StudioPublishPrepared = CreateWorldExperiencePlaceStudioPublishResponseData;

const e = encodeURIComponent;

export class WorldsStudioAgentResource {
  constructor(private readonly http: HttpClient) {}


  /** The engine's class table; with `name`, one class with every property, its type, default and JSON encoding. */
  classes(name?: string) {
    return this.http.request<GetWorldStudioClassResponse>({ method: 'GET', path: '/v1/worlds/studio/classes', query: name ? { name } : undefined });
  }

  /** The live instance tree under `path` (default: every service), `depth` levels down (default 3, max 12). */
  tree(experienceId: string, placeId: string, q: { path?: string; depth?: number } = {}) {
    return this.http.request<{ data: StudioTree }>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/places/${e(placeId)}/studio/tree`, query: q });
  }

  /** One instance by path (or session `id`). */
  instance(experienceId: string, placeId: string, q: { path?: string; id?: string }) {
    return this.http.request<{ data: StudioInstance }>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/places/${e(placeId)}/studio/instance`, query: q });
  }

  /** Instances by name (contains), class and/or tag. */
  find(experienceId: string, placeId: string, q: { name?: string; class?: string; tag?: string; limit?: number }) {
    return this.http.request<GetWorldExperiencePlaceStudioFindResponse>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/places/${e(placeId)}/studio/find`, query: q });
  }

  /** A plan (top) or front SVG drawing of the parts under `path`, with spawns and parts that will fall. */
  snapshot(experienceId: string, placeId: string, q: { path?: string; view?: 'top' | 'front'; labels?: boolean } = {}) {
    const query = { ...(q.path ? { path: q.path } : {}), ...(q.view ? { view: q.view } : {}), ...(q.labels !== undefined ? { labels: String(q.labels) } : {}) };
    return this.http.request<{ data: StudioSnapshot }>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/places/${e(placeId)}/studio/snapshot`, query });
  }

  /** Apply edits as ONE batch (all-or-nothing). `batch` makes a retry safe; `note` shows in the activity history. */
  edits(experienceId: string, placeId: string, body: { edits: StudioEdit[]; batch?: string; note?: string }) {
    return this.http.request<{ data: StudioEditResult }>({ method: 'POST', path: `/v1/worlds/experiences/${e(experienceId)}/places/${e(placeId)}/studio/edits`, body });
  }

  /** A script's current source, your draft (if any) and their lint. */
  readScript(experienceId: string, placeId: string, path: string) {
    return this.http.request<{ data: StudioScript }>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/places/${e(placeId)}/studio/script`, query: { path } });
  }

  /** Save your draft of a script (the place does not change yet); returns lint and the diff from the current source. */
  writeScript(experienceId: string, placeId: string, path: string, source: string) {
    return this.http.request<{ data: StudioDraftSaved }>({
      method: 'PUT', path: `/v1/worlds/experiences/${e(experienceId)}/places/${e(placeId)}/studio/script`, body: { path, source },
    });
  }

  /** Commit your draft (or `source`) with a three-way merge. A conflict is a 409 merge_conflict carrying both sides. */
  commitScript(experienceId: string, placeId: string, path: string, body: { source?: string; baseSource?: string } = {}) {
    return this.http.request<{ data: { path: string; nodeId: string; seq: number; source: string; lint: StudioLint[] } }>({
      method: 'POST', path: `/v1/worlds/experiences/${e(experienceId)}/places/${e(placeId)}/studio/script/commit`, body: { path, ...body },
    });
  }

  /** Discard your draft of a script. */
  discardScript(experienceId: string, placeId: string, path: string) {
    return this.http.request<{ data: { discarded: true } }>({ method: 'DELETE', path: `/v1/worlds/experiences/${e(experienceId)}/places/${e(placeId)}/studio/script`, query: { path } });
  }

  /** Insert a Toolbox asset under `parentPath` (default Workspace; ServerScripts for script assets). */
  insertAsset(experienceId: string, placeId: string, body: { assetId: string; parentPath?: string }) {
    return this.http.request<{ data: { version: number; credits: unknown[]; seq: number | null; paths: string[] } }>({ method: 'POST', path: `/v1/worlds/experiences/${e(experienceId)}/places/${e(placeId)}/studio/insert-asset`, body });
  }

  /** The publish checks on the place as the live session holds it. */
  problems(experienceId: string, placeId: string) {
    return this.http.request<{ data: StudioProblems }>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/places/${e(placeId)}/studio/problems` });
  }

  /** Start a cloud test (a real fleet server on a private test version). Read its Output from `outputCursor`. */
  playtest(experienceId: string, placeId: string) {
    return this.http.request<CreateWorldExperiencePlaceStudioPlaytestResponse>({ method: 'POST', path: `/v1/worlds/experiences/${e(experienceId)}/places/${e(placeId)}/studio/playtest` });
  }

  /** Stop this place's cloud-test servers. */
  stopPlaytest(experienceId: string, placeId: string) {
    return this.http.request<CreateWorldExperiencePlaceStudioPlaytestStopResponse>({ method: 'POST', path: `/v1/worlds/experiences/${e(experienceId)}/places/${e(placeId)}/studio/playtest/stop` });
  }

  /** Server Output after `since` (cloud tests by default; scope 'all' adds live servers' errors). */
  output(experienceId: string, placeId: string, q: { since?: number; serverId?: string; level?: 'info' | 'warn' | 'error'; scope?: 'test' | 'all'; limit?: number } = {}) {
    return this.http.request<GetWorldExperiencePlaceStudioOutputResponse>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/places/${e(placeId)}/studio/output`, query: q });
  }

  /** Prepare a publish from the live session (checks, details, rating answers, access). Never submits. */
  publish(experienceId: string, placeId: string, body: StudioPublishInput = {}) {
    return this.http.request<CreateWorldExperiencePlaceStudioPublishResponse>({ method: 'POST', path: `/v1/worlds/experiences/${e(experienceId)}/places/${e(placeId)}/studio/publish`, body });
  }
}
