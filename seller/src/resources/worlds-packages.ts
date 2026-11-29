import type { HttpClient } from './_shared.js';
import type {
  CreateWorldExperiencePlacePackageResponse,
  CreateWorldExperiencePlacePackageUpdateResponse,
  CreateWorldExperiencePlacePackageUpdateResponseData,
  CreateWorldPackageToolboxResponse,
  UpdateWorldExperiencePlacePackageResponse,
} from '../generated/api-types.js';

// ─── Crossly Carnival Packages: versioned reusable models and modules ───
//
// A package is one root node (a Model, a Folder of ModuleScripts, or one
// ModuleScript) you publish in numbered, immutable versions and insert into any
// place of any experience you can edit (docs/creator/04 §4). Each copy carries
// its link on its root (CrosslyPackage* attributes) and an auto-update toggle:
// publishing a version updates every auto-updating copy that was not edited in
// its place, through that place's co-editing session (open Studios see it land).
// Scripts import a package's modules as `package:<Name>` or
// `package:<Name>/<Path/To/Module>`. Scopes: worlds:read, worlds:write.

export interface WorldsPackageNode {
  class: string;
  name?: string;
  props?: Record<string, unknown>;
  attributes?: Record<string, unknown>;
  tags?: string[];
  children?: WorldsPackageNode[];
}

export interface WorldsPackage {
  id: string;
  name: string;
  description: string;
  latestVersion: number;
  toolboxAssetId: string | null;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
  /** Places holding at least one copy, as last indexed. */
  places: number;
}

export interface WorldsPackageVersion {
  number: number;
  notes: string;
  contentHash: string;
  sha256: string;
  bytes: number;
  nodeCount: number;
  hasScripts: boolean;
  createdAt: string;
}

export interface WorldsPackageSource {
  experienceId: string;
  placeId: string;
  /** Node id in the place's co-editing session. */
  nodeId: string;
}

export type WorldsPackageCreateInput = { name: string; description?: string; notes?: string } & ({ node: WorldsPackageNode } | { from: WorldsPackageSource });
export type WorldsPackagePublishInput = { notes?: string } & ({ node: WorldsPackageNode } | { from: WorldsPackageSource });

export interface WorldsPackagePropagation {
  placeId: string;
  experienceId: string;
  updated: number;
  skippedModified: number;
  pinned: number;
  error: string | null;
}

export interface WorldsPackagePublish {
  package: WorldsPackage;
  version: WorldsPackageVersion;
  propagation: WorldsPackagePropagation[];
  /** Same content as the newest version: nothing was published. */
  unchanged: boolean;
}

export interface WorldsPackageCopy {
  nodeId: string;
  path: string;
  packageId: string;
  name: string;
  version: number;
  autoUpdate: boolean;
  modified: boolean;
  latestVersion: number | null;
  updateAvailable: boolean;
  packageArchived: boolean;
}

export type WorldsPackageUpdate = CreateWorldExperiencePlacePackageUpdateResponseData;

const e = encodeURIComponent;

export class WorldsPackagesResource {
  constructor(private readonly http: HttpClient) {}

  /** Your package library, newest first (archived ones with `archived: true`). */
  list(params: { archived?: boolean } = {}) {
    return this.http.request<{ data: WorldsPackage[] }>({ method: 'GET', path: '/v1/worlds/packages', query: params.archived ? { archived: 'true' } : undefined });
  }

  /** Create a package (v1) from a node, or from a node in a place (which becomes copy v1, auto-updating). */
  create(input: WorldsPackageCreateInput, opts: { idempotencyKey?: string } = {}) {
    return this.http.request<{ data: WorldsPackage & { versions: WorldsPackageVersion[] } }>({ method: 'POST', path: '/v1/worlds/packages', body: input, idempotencyKey: opts.idempotencyKey });
  }

  get(packageId: string) {
    return this.http.request<{ data: WorldsPackage & { versions: WorldsPackageVersion[] } }>({ method: 'GET', path: `/v1/worlds/packages/${e(packageId)}` });
  }

  update(packageId: string, input: { name?: string; description?: string }) {
    return this.http.request<{ data: WorldsPackage }>({ method: 'PATCH', path: `/v1/worlds/packages/${e(packageId)}`, body: input });
  }

  /** Archive: hidden from the library; copies keep working but receive no more updates. */
  archive(packageId: string) {
    return this.http.request<{ data: WorldsPackage }>({ method: 'DELETE', path: `/v1/worlds/packages/${e(packageId)}` });
  }

  /** Publish a version; returns what the auto-update did in each place holding copies. */
  publish(packageId: string, input: WorldsPackagePublishInput) {
    return this.http.request<{ data: WorldsPackagePublish }>({ method: 'POST', path: `/v1/worlds/packages/${e(packageId)}/versions`, body: input });
  }

  version(packageId: string, number: number) {
    return this.http.request<{ data: WorldsPackageVersion & { node: WorldsPackageNode } }>({ method: 'GET', path: `/v1/worlds/packages/${e(packageId)}/versions/${number}` });
  }

  /** List the newest version in the Toolbox (kind package; Toolbox review and pricing apply). */
  toToolbox(packageId: string, input: { priceCents?: number; tags?: string[]; notes?: string } = {}) {
    return this.http.request<CreateWorldPackageToolboxResponse>({ method: 'POST', path: `/v1/worlds/packages/${e(packageId)}/toolbox`, body: input });
  }

  /** Package copies in a place, with their state. */
  copies(experienceId: string, placeId: string) {
    return this.http.request<{ data: WorldsPackageCopy[] }>({ method: 'GET', path: `/v1/worlds/experiences/${e(experienceId)}/places/${e(placeId)}/packages` });
  }

  /** Insert a copy (default: newest version, auto-update on; modules go to ReplicatedStorage, the rest to Workspace). */
  insert(experienceId: string, placeId: string, input: { packageId: string; version?: number; parentId?: string; autoUpdate?: boolean }) {
    return this.http.request<CreateWorldExperiencePlacePackageResponse>({ method: 'POST', path: `/v1/worlds/experiences/${e(experienceId)}/places/${e(placeId)}/packages`, body: input });
  }

  /** Update a copy (default: to the newest version). An edited copy needs `force: true`. */
  updateCopy(experienceId: string, placeId: string, nodeId: string, input: { version?: number; force?: boolean } = {}) {
    return this.http.request<CreateWorldExperiencePlacePackageUpdateResponse>({ method: 'POST', path: `/v1/worlds/experiences/${e(experienceId)}/places/${e(placeId)}/packages/${e(nodeId)}/update`, body: input });
  }

  setAutoUpdate(experienceId: string, placeId: string, nodeId: string, autoUpdate: boolean) {
    return this.http.request<UpdateWorldExperiencePlacePackageResponse>({ method: 'PATCH', path: `/v1/worlds/experiences/${e(experienceId)}/places/${e(placeId)}/packages/${e(nodeId)}`, body: { autoUpdate } });
  }
}
