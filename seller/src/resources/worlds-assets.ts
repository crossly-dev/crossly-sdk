import type { HttpClient } from './_shared.js';
import type { CreateWorldExperienceGalleryUploadUrlResponse } from '../generated/api-types.js';

// ─── Crossly Carnival imported meshes (Studio's Import Mesh) ───
//
// What Studio's Import Mesh dialog does, for CI and agents (docs/creator/04 §4):
// a .glb goes through the same safety parse and budget report as every creator
// model, is stored on the Crossly CDN (quarantined until a reviewed publish
// uses it), gets a phone LOD over 5k triangles and a convex collision hull, and
// comes back as a MeshPart node ready to insert — or inserted straight into a
// place's live co-editing session with `placeId`.
// Scopes: worlds:read, worlds:write (and a paid seller plan to import).

export type WorldsCollisionFidelity = 'Box' | 'Hull';

export interface WorldsMeshBudgetLine {
  key: string;
  label: string;
  tier: 'phone' | 'desktop' | 'any';
  value: number;
  limit: number;
  pass: boolean;
  unit: string;
}

export interface WorldsMeshReport {
  summary: { bytes: number; triangles: number; primitives: number; maxTextureEdge: number; meshes: number; images: number; nodes: number; animations: number };
  lines: WorldsMeshBudgetLine[];
  problems: string[];
  suggestions: Array<{ kind: 'auto' | 'action'; message: string }>;
  fitsPhone: boolean;
  fitsDesktop: boolean;
}

export interface WorldsMeshCheck {
  report: WorldsMeshReport;
  ok: boolean;
  /** Plain-English problems with the numbers. */
  errors: string[];
  /** What to do about them. */
  fixes: string[];
  /** A phone LOD copy will be made. */
  makesLod: boolean;
  /** Bounds in the file's units (metres), null when the file has no geometry. */
  meshSize: [number, number, number] | null;
  hullPoints: number;
}

export interface WorldsMeshAsset {
  id: string;
  name: string;
  sha256: string;
  meshPath: string;
  lodPath: string | null;
  /** Loadable now: the CDN path once reviewed, else a short-lived signed path for you. */
  previewUrl: string;
  lodPreviewUrl: string | null;
  bytes: number;
  triangles: number;
  lodTriangles: number | null;
  meshSize: [number, number, number];
  hullPoints: number;
  moderation: 'pending' | 'approved';
  report: WorldsMeshReport;
  createdAt: string;
}

export interface WorldsPlaceNodeJson {
  class: string;
  name?: string;
  props?: Record<string, unknown>;
  attributes?: Record<string, unknown>;
  children?: WorldsPlaceNodeJson[];
}

export interface WorldsMeshImport {
  asset: WorldsMeshAsset;
  /** The MeshPart to insert (true scale, anchored, resting on `position`). */
  node: WorldsPlaceNodeJson;
  check: WorldsMeshCheck;
  /** Set when `placeId` was given: the op sequence and the new node's id in the place. */
  inserted: { seq: number; rootIds: string[] } | null;
}

export interface WorldsMeshImportInput {
  /** The .glb, base64. */
  glbBase64: string;
  name?: string;
  fileName?: string;
  /** Default Hull (convex hull of the mesh); Box = the part's Size box. */
  collision?: WorldsCollisionFidelity;
  /** Insert into this place through its co-editing session. */
  placeId?: string;
  /** Parent node id in that place (default Workspace). */
  parentId?: string;
  /** Studs; the part rests on this point. */
  position?: [number, number, number];
}

const e = encodeURIComponent;

/** A game's gallery item (0923): shown on its /games page once a person approved it. */
/** Where a gallery item shows (1176): the ordered gallery, or the game's single icon / thumbnail / trailer. */
export type WorldsMediaRole = 'gallery' | 'icon' | 'thumbnail' | 'trailer';

export interface WorldsGalleryItem {
  id: string;
  kind: 'image' | 'video';
  role: WorldsMediaRole;
  url: string;
  posterUrl: string | null;
  caption: string;
  /** A YouTube / Vimeo trailer link (`url` is its canonical watch address): the privacy-enhanced player to embed. */
  external?: { provider: 'youtube' | 'vimeo'; id: string; embedUrl: string } | null;
  status: 'pending' | 'approved' | 'rejected';
  position: number;
  /** The reviewer's note on a rejected item. */
  reviewNote: string | null;
  bytes: number;
  submittedAt: string;
  decidedAt: string | null;
}

export interface WorldsGallery {
  items: WorldsGalleryItem[];
  limits: { maxImages: number; maxVideos: number; maxPending: number; maxImageBytes: number; maxVideoBytes: number; maxCaption: number };
}

export interface WorldsGalleryAddInput {
  kind: 'image' | 'video';
  /** The publicUrl from `galleryUploadUrl` (your own upload). */
  url: string;
  /** A video's still: another uploaded image's publicUrl. */
  posterUrl?: string | null;
  caption?: string;
  /** Default gallery. icon / thumbnail take an image, trailer a video; the current holder goes back to the gallery. */
  role?: WorldsMediaRole;
}

export class WorldsAssetsResource {
  constructor(private readonly http: HttpClient) {}

  /** Meshes imported into the experience, newest first. */
  list(id: string, opts: { limit?: number } = {}) {
    return this.http.request<{ data: WorldsMeshAsset[] }>({ method: 'GET', path: `/v1/worlds/experiences/${e(id)}/assets`, query: opts });
  }

  /** The budget report and verdict for a .glb, storing nothing. */
  checkMesh(id: string, glbBase64: string) {
    return this.http.request<{ data: WorldsMeshCheck }>({ method: 'POST', path: `/v1/worlds/experiences/${e(id)}/assets/meshes/check`, body: { glbBase64 } });
  }

  /** Import a .glb as a MeshPart (and insert it into `placeId` when given). */
  importMesh(id: string, input: WorldsMeshImportInput, opts: { idempotencyKey?: string } = {}) {
    return this.http.request<{ data: WorldsMeshImport }>({ method: 'POST', path: `/v1/worlds/experiences/${e(id)}/assets/meshes`, body: input, idempotencyKey: opts.idempotencyKey });
  }

  // -- Gallery: screenshots + videos on the game's page (0923) --

  /** A presigned upload for a gallery file: PUT it to uploadUrl (same Content-Type, exact Content-Length), then `addGalleryItem` with publicUrl. */
  galleryUploadUrl(id: string, input: { kind: 'image' | 'video'; fileName: string; contentType: string; contentLength: number }) {
    return this.http.request<CreateWorldExperienceGalleryUploadUrlResponse>({ method: 'POST', path: `/v1/worlds/experiences/${e(id)}/gallery/upload-url`, body: input });
  }

  /** The gallery with each item's review state, and the limits. */
  gallery(id: string) {
    return this.http.request<{ data: WorldsGallery }>({ method: 'GET', path: `/v1/worlds/experiences/${e(id)}/gallery` });
  }

  /** Add an uploaded screenshot or video. It waits for a person, then shows on the game's page. */
  addGalleryItem(id: string, input: WorldsGalleryAddInput) {
    return this.http.request<{ data: WorldsGalleryItem }>({ method: 'POST', path: `/v1/worlds/experiences/${e(id)}/gallery`, body: input });
  }

  /** Change a caption (an approved item with new words goes back to review). */
  updateGalleryItem(id: string, mediaId: string, input: { caption?: string }) {
    return this.http.request<{ data: WorldsGalleryItem }>({ method: 'PATCH', path: `/v1/worlds/experiences/${e(id)}/gallery/${e(mediaId)}`, body: input });
  }

  /** Put the gallery in this order (the ids you list first). */
  orderGallery(id: string, ids: string[]) {
    return this.http.request<{ data: WorldsGalleryItem[] }>({ method: 'PUT', path: `/v1/worlds/experiences/${e(id)}/gallery/order`, body: { ids } });
  }

  /** Make an item the game's icon or thumbnail (an image), its trailer (a video), or put it back in the gallery. */
  setGalleryItemRole(id: string, mediaId: string, role: WorldsMediaRole) {
    return this.http.request<{ data: WorldsGalleryItem[] }>({ method: 'PUT', path: `/v1/worlds/experiences/${e(id)}/gallery/${e(mediaId)}/role`, body: { role } });
  }

  /** Set the trailer to a YouTube or Vimeo link (https; any other host is 400 trailer_host_not_allowed). It waits for review. */
  setGalleryTrailerUrl(id: string, url: string) {
    return this.http.request<{ data: WorldsGalleryItem }>({ method: 'PUT', path: `/v1/worlds/experiences/${e(id)}/gallery/trailer-url`, body: { url } });
  }

  /** Take an item off the game's page now. */
  removeGalleryItem(id: string, mediaId: string) {
    return this.http.request<{ data: { removed: true } }>({ method: 'DELETE', path: `/v1/worlds/experiences/${e(id)}/gallery/${e(mediaId)}` });
  }
}
