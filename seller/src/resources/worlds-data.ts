import type { HttpClient } from './_shared.js';
import type {
  CreateWorldExperienceMessagingResponse,
  CreateWorldPartyInviteResponse,
  DeleteSpatialSceneGrantResponse,
  DeleteSpatialSceneNodeResponse,
  UpdateWorldExperienceMemoryMapResponse,
} from '../generated/api-types.js';

// ─── Crossly Carnival data: DataStores, OrderedStores, MemoryStores, Messaging ─
//
// The same stores your experience's servers use in-game (docs/creator/03 §16,
// 09 §4.5–4.6 — Roblox Open Cloud parity), for back-ends, admin tools and
// support fixes. Scope `worlds:data`; works with an experience API key.
// In-game and API calls share one budget per experience (DataStore
// 300 + 10 × CCU requests/min, MemoryStore 1,000 + 120 × CCU ops/min,
// Messaging 150 + 60 × servers publishes/min) — over it is a 429 with
// Retry-After. Writes need a Starter plan; deletes never do.
//
// Keys are per experience. Tag player data with `userIds` (the player's
// pairwise `sub`): deleting their Crossly account erases every tagged key.

export interface WorldsDataPage<T> {
  data: T[];
  pagination: { limit: number; nextCursor: string | null; hasMore: boolean };
}

export interface WorldsDataEntry<T = unknown> {
  store: string;
  scope: string;
  key: string;
  version: number;
  value: T;
  sizeBytes: number;
  userIds: string[];
  attributes: Record<string, string | number | boolean>;
  createdAt: string;
  updatedAt: string;
}

export interface WorldsDataWrite {
  store: string;
  scope: string;
  key: string;
  version: number;
  sizeBytes: number;
  userIds: string[];
  attributes: Record<string, string | number | boolean>;
  updatedAt: string;
}

export interface WorldsDataKey {
  key: string;
  scope: string;
  version: number;
  sizeBytes: number;
  userIds: string[];
  updatedAt: string;
}

export interface WorldsDataVersion {
  version: number;
  sizeBytes: number;
  deleted: boolean;
  author: string;
  current: boolean;
  createdAt: string;
}

export interface WorldsDataStoreSummary {
  store: string;
  keys: number;
  bytes: number;
  updatedAt: string | null;
}

export interface WorldsOrderedEntry {
  key: string;
  value: number;
  rank?: number;
  updatedAt: string;
}

export interface WorldsMemoryItem<T = unknown> {
  key: string;
  value: T;
  version: number;
  expiresAt: string;
  sortKey?: number;
}

export interface WorldsDataUsage {
  ccu: number;
  servers: number;
  lifetimePlayers: number;
  datastore: { requestsPerMinute: number; storageBytes: number; storageLimitBytes: number; keys: number };
  memory: { opsPerMinute: number; bytes: number | null; limitBytes: number | null };
  messaging: { publishesPerMinute: number };
}

export interface WorldsDataSetInput<T = unknown> {
  value: T;
  /** Player subs this value belongs to (max 4) — erased with their account. */
  userIds?: string[];
  attributes?: Record<string, string | number | boolean>;
  /** Write only at this version (If-Match); `null` = only if the key does not exist. 412 otherwise. */
  ifVersion?: number | null;
  scope?: string;
}

// Answer shapes as aliases: the parity scanner reads `request<…>(` and stops at the first `>`.
type KeysPage = WorldsDataPage<WorldsDataKey>;
type VersionsPage = WorldsDataPage<WorldsDataVersion>;
type OrderedPage = WorldsDataPage<WorldsOrderedEntry>;
type MemoryPage = WorldsDataPage<WorldsMemoryItem>;
type EntryAnswer = { data: WorldsDataEntry };
type QueueReadAnswer = { data: { readId: string | null; invisibleUntil: string | null; items: QueueItem[] } };
type QueuePeekAnswer = { data: { ready: number; inFlight: number; head: QueueItem[] } };

export interface QueueItem {
  id: string;
  value: unknown;
}

const e = (s: string): string => encodeURIComponent(s);

export class WorldsDataResource {
  constructor(private readonly http: HttpClient) {}

  /** Live quotas and usage: CCU, per-minute budgets, DataStore storage, MemoryStore memory. */
  usage(experienceId: string) {
    return this.http.request<{ data: WorldsDataUsage }>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/data/usage` });
  }

  // ── DataStores ──

  /** The experience's DataStores with key counts and bytes. */
  listStores(experienceId: string) {
    return this.http.request<{ data: WorldsDataStoreSummary[] }>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/datastores` });
  }

  /** Keys in key order; `prefix`, `scope`, cursor-paged. */
  listKeys(experienceId: string, store: string, params: { prefix?: string; scope?: string; cursor?: string; limit?: number } = {}) {
    return this.http.request<KeysPage>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/datastores/${e(store)}/entries`, query: params });
  }

  /** A key's current value and version (404 when absent). */
  get(experienceId: string, store: string, key: string, params: { scope?: string } = {}) {
    return this.http.request<EntryAnswer>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/datastores/${e(store)}/entries/${e(key)}`, query: params });
  }

  /** Write a new version. With `ifVersion` it is a compare-and-set (412 on a stale version). */
  set(experienceId: string, store: string, key: string, input: WorldsDataSetInput) {
    return this.http.request<{ data: WorldsDataWrite }>({ method: 'PUT', path: `/v1/worlds/experiences/${e(experienceId)}/datastores/${e(store)}/entries/${e(key)}`, body: input });
  }

  /** Atomically add `by` (default 1) to a numeric key. */
  increment(experienceId: string, store: string, key: string, input: { by?: number; userIds?: string[]; scope?: string } = {}) {
    return this.http.request<{ data: WorldsDataWrite & { value: number } }>({ method: 'POST', path: `/v1/worlds/experiences/${e(experienceId)}/datastores/${e(store)}/entries/${e(key)}/increment`, body: input });
  }

  /** Remove a key (history stays readable for 30 days). `ifVersion` makes it conditional. */
  remove(experienceId: string, store: string, key: string, params: { scope?: string; ifVersion?: number } = {}) {
    return this.http.request<{ data: { removed: boolean; version: number | null; previous: unknown } }>({ method: 'DELETE', path: `/v1/worlds/experiences/${e(experienceId)}/datastores/${e(store)}/entries/${e(key)}`, query: params });
  }

  /** Versions of a key, newest first. */
  listVersions(experienceId: string, store: string, key: string, params: { scope?: string; cursor?: string; limit?: number } = {}) {
    return this.http.request<VersionsPage>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/datastores/${e(store)}/entries/${e(key)}/versions`, query: params });
  }

  /** One version of a key (removed ones included). */
  getVersion(experienceId: string, store: string, key: string, version: number, params: { scope?: string } = {}) {
    return this.http.request<EntryAnswer>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/datastores/${e(store)}/entries/${e(key)}/versions/${version}`, query: params });
  }

  // ── OrderedStores ──

  /** A ranked page (desc by default); `min`/`max` bound the values. */
  ordered(experienceId: string, store: string, params: { order?: 'asc' | 'desc'; limit?: number; cursor?: string; min?: number; max?: number; scope?: string } = {}) {
    return this.http.request<OrderedPage>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/ordered/${e(store)}`, query: params });
  }

  orderedGet(experienceId: string, store: string, key: string, params: { scope?: string } = {}) {
    return this.http.request<{ data: WorldsOrderedEntry }>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/ordered/${e(store)}/entries/${e(key)}`, query: params });
  }

  orderedSet(experienceId: string, store: string, key: string, input: { value: number; userIds?: string[]; scope?: string }) {
    return this.http.request<{ data: WorldsOrderedEntry }>({ method: 'PUT', path: `/v1/worlds/experiences/${e(experienceId)}/ordered/${e(store)}/entries/${e(key)}`, body: input });
  }

  orderedIncrement(experienceId: string, store: string, key: string, input: { by?: number; userIds?: string[]; scope?: string } = {}) {
    return this.http.request<{ data: WorldsOrderedEntry }>({ method: 'POST', path: `/v1/worlds/experiences/${e(experienceId)}/ordered/${e(store)}/entries/${e(key)}/increment`, body: input });
  }

  orderedRemove(experienceId: string, store: string, key: string, params: { scope?: string } = {}) {
    return this.http.request<{ data: { removed: boolean; previous: number | null } }>({ method: 'DELETE', path: `/v1/worlds/experiences/${e(experienceId)}/ordered/${e(store)}/entries/${e(key)}`, query: params });
  }

  // ── MemoryStores ──

  /** Add an item to a queue (ttlSeconds ≤ 45 days; priority 0-1000, higher first). */
  queueAdd(experienceId: string, queue: string, input: { value: unknown; ttlSeconds: number; priority?: number }) {
    return this.http.request<CreateWorldPartyInviteResponse>({ method: 'POST', path: `/v1/worlds/experiences/${e(experienceId)}/memory/queues/${e(queue)}/items`, body: input });
  }

  /** Read and hide up to `count` items; remove them with the readId before `invisibilitySeconds` pass. */
  queueRead(experienceId: string, queue: string, input: { count?: number; invisibilitySeconds?: number; allOrNothing?: boolean } = {}) {
    return this.http.request<QueueReadAnswer>({ method: 'POST', path: `/v1/worlds/experiences/${e(experienceId)}/memory/queues/${e(queue)}/read`, body: input });
  }

  /** Remove the items of one read (409 when it lapsed). */
  queueRemove(experienceId: string, queue: string, readId: string) {
    return this.http.request<DeleteSpatialSceneNodeResponse>({ method: 'DELETE', path: `/v1/worlds/experiences/${e(experienceId)}/memory/queues/${e(queue)}/reads/${e(readId)}` });
  }

  /** Queue length and its head, without hiding anything. */
  queuePeek(experienceId: string, queue: string, params: { count?: number } = {}) {
    return this.http.request<QueuePeekAnswer>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/memory/queues/${e(queue)}`, query: params });
  }

  mapList(experienceId: string, map: string, params: { cursor?: string; limit?: number } = {}) {
    return this.http.request<MemoryPage>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/memory/maps/${e(map)}`, query: params });
  }

  mapGet(experienceId: string, map: string, key: string) {
    return this.http.request<{ data: WorldsMemoryItem }>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/memory/maps/${e(map)}/${e(key)}` });
  }

  mapSet(experienceId: string, map: string, key: string, input: { value: unknown; ttlSeconds: number; ifVersion?: number | null }) {
    return this.http.request<UpdateWorldExperienceMemoryMapResponse>({ method: 'PUT', path: `/v1/worlds/experiences/${e(experienceId)}/memory/maps/${e(map)}/${e(key)}`, body: input });
  }

  mapRemove(experienceId: string, map: string, key: string, params: { ifVersion?: number } = {}) {
    return this.http.request<DeleteSpatialSceneGrantResponse>({ method: 'DELETE', path: `/v1/worlds/experiences/${e(experienceId)}/memory/maps/${e(map)}/${e(key)}`, query: params });
  }

  /** A sorted map in order (sortKey, then key). */
  sortedRange(experienceId: string, map: string, params: { order?: 'asc' | 'desc'; limit?: number; cursor?: string } = {}) {
    return this.http.request<MemoryPage>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/memory/sorted/${e(map)}`, query: params });
  }

  sortedGet(experienceId: string, map: string, key: string) {
    return this.http.request<{ data: WorldsMemoryItem }>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/memory/sorted/${e(map)}/${e(key)}` });
  }

  sortedSet(experienceId: string, map: string, key: string, input: { value: unknown; ttlSeconds: number; sortKey?: number; ifVersion?: number | null }) {
    return this.http.request<UpdateWorldExperienceMemoryMapResponse>({ method: 'PUT', path: `/v1/worlds/experiences/${e(experienceId)}/memory/sorted/${e(map)}/${e(key)}`, body: input });
  }

  sortedRemove(experienceId: string, map: string, key: string, params: { ifVersion?: number } = {}) {
    return this.http.request<DeleteSpatialSceneGrantResponse>({ method: 'DELETE', path: `/v1/worlds/experiences/${e(experienceId)}/memory/sorted/${e(map)}/${e(key)}`, query: params });
  }

  // ── Messaging ──

  /** Publish to every live server of the experience subscribed to `topic` (≤ 1 KB). */
  publish(experienceId: string, topic: string, message: unknown) {
    return this.http.request<CreateWorldExperienceMessagingResponse>({ method: 'POST', path: `/v1/worlds/experiences/${e(experienceId)}/messaging/${e(topic)}`, body: { message } });
  }
}
