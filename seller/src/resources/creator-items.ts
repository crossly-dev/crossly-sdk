import type { HttpClient } from './_shared.js';
import type {
  CreateCreatorItemModelCheckResponse,
  CreateCreatorItemPreviewResponse,
  ListCreatorItemModelsItemReport,
  ListCreatorItemModelsItemReportLines,
} from '../generated/api-types.js';

// ─── Creator Studio → Items (docs/creator/02-CREATOR-STUDIO.md §4.2) ──────
//
// Make wearables from Crossly's garment templates (recolour the panels, pass
// the automated budget checks, submit for review) and upload your own .glb
// models against the world-kit budgets. Writes need the `items:write` (or `world:create`) scope
// AND a paid seller plan (Starter or above) on the token's owner; nothing here
// goes on sale until it is reviewed.

export type CreatorAvatarSlot = 'avatar_head' | 'avatar_body' | 'avatar_outer' | 'avatar_legs' | 'avatar_feet' | 'avatar_back';
export interface CreatorWearableTemplate {
  key: string; name: string; model: string; meshProfile: string; slot: CreatorAvatarSlot; panels: string[]; defaults: Record<string, string>;
  triangles: number; drawCalls: number; joints: number; bytes: number; lodTriangles: number | null; pair?: boolean;
}
export interface CreatorWearableBudget { phone: { triangles: number; drawCalls: number }; desktop: { triangles: number; drawCalls: number }; joints: number; bytes: number; colourways: number }
export interface CreatorColourway { name: string; colors: Record<string, string> }
export interface CreatorCheck { key: string; label: string; pass: boolean; detail: string }
export interface CreatorWearable {
  id: string; templateKey: string; template: { name: string; model: string; slot: CreatorAvatarSlot; panels: string[] } | null; slug: string; name: string; description: string | null;
  colourways: CreatorColourway[]; priceCosm: number; maxSupply: number | null; status: 'draft' | 'in_review' | 'live' | 'rejected' | 'changes_requested';
  checks: { ok: boolean; checks: CreatorCheck[] }; previewImageUrl: string | null; reviewNote: string | null;
  cosmetics: Array<{ colourway: string; cosmeticId: string; sku: string; active: boolean; review: string | null }>; submittedAt: string | null; updatedAt: string;
}
export interface CreatorWearableInput {
  templateKey: string; slug: string; name: string; description?: string; colourways: CreatorColourway[];
  /** Whole COSM. */ priceCosm: number; maxSupply?: number | null;
}
export type CreatorWearablePatch = Partial<Omit<CreatorWearableInput, 'templateKey' | 'slug'>>;
export type CreatorModelUse = 'prop' | 'wearable';
export type CreatorBudgetLine = ListCreatorItemModelsItemReportLines;
export type CreatorGlbReport = ListCreatorItemModelsItemReport;
export interface CreatorModel {
  id: string; name: string; use: CreatorModelUse; sha256: string; assetPath: string; bytes: number; triangles: number;
  status: 'draft' | 'in_review' | 'approved' | 'rejected'; reviewNote: string | null; report: CreatorGlbReport; submittedAt: string | null; createdAt: string; updatedAt: string;
}

export class CreatorItemsResource {
  constructor(private readonly http: HttpClient) {}

  /** Garment templates and the per-wearable budget. */
  templates() {
    return this.http.request<{ data: { templates: CreatorWearableTemplate[]; budget: CreatorWearableBudget } }>({ method: 'GET', path: '/v1/creator/items/templates' });
  }
  /** Your wearables. */
  wearables() {
    return this.http.request<{ data: CreatorWearable[] }>({ method: 'GET', path: '/v1/creator/items/wearables' });
  }
  /** Start a wearable from a template (text filtered; answers its checks). */
  createWearable(input: CreatorWearableInput) {
    return this.http.request<{ data: CreatorWearable }>({ method: 'POST', path: '/v1/creator/items/wearables', body: input });
  }
  /** One wearable. */
  wearable(id: string) {
    return this.http.request<{ data: CreatorWearable }>({ method: 'GET', path: `/v1/creator/items/wearables/${encodeURIComponent(id)}` });
  }
  /** Edit a draft wearable. */
  updateWearable(id: string, patch: CreatorWearablePatch) {
    return this.http.request<{ data: CreatorWearable }>({ method: 'PATCH', path: `/v1/creator/items/wearables/${encodeURIComponent(id)}`, body: patch });
  }
  /** Delete a draft wearable. */
  deleteWearable(id: string) {
    return this.http.request<void>({ method: 'DELETE', path: `/v1/creator/items/wearables/${encodeURIComponent(id)}` });
  }
  /** Submit for review (each colourway becomes a design). */
  submitWearable(id: string, previewImageUrl: string) {
    return this.http.request<{ data: CreatorWearable }>({ method: 'POST', path: `/v1/creator/items/wearables/${encodeURIComponent(id)}/submit`, body: { previewImageUrl } });
  }
  /** Upload a preview PNG (base64); answers its https URL. */
  uploadPreview(pngBase64: string) {
    return this.http.request<CreateCreatorItemPreviewResponse>({ method: 'POST', path: '/v1/creator/items/previews', body: { pngBase64 } });
  }
  /** The budget report for a .glb, storing nothing. */
  checkModel(glbBase64: string, use: CreatorModelUse = 'prop') {
    return this.http.request<CreateCreatorItemModelCheckResponse>({ method: 'POST', path: '/v1/creator/items/models/check', body: { glbBase64, use } });
  }
  /** Your uploaded models. */
  models() {
    return this.http.request<{ data: CreatorModel[] }>({ method: 'GET', path: '/v1/creator/items/models' });
  }
  /** Upload a .glb (refused over budget, with the numbers). */
  uploadModel(input: { name: string; glbBase64: string; use?: CreatorModelUse }) {
    return this.http.request<{ data: CreatorModel }>({ method: 'POST', path: '/v1/creator/items/models', body: input });
  }
  /** One model. */
  model(id: string) {
    return this.http.request<{ data: CreatorModel }>({ method: 'GET', path: `/v1/creator/items/models/${encodeURIComponent(id)}` });
  }
  /** Send a model to review. */
  submitModel(id: string) {
    return this.http.request<{ data: CreatorModel }>({ method: 'POST', path: `/v1/creator/items/models/${encodeURIComponent(id)}/submit` });
  }
  /** Delete a draft or rejected model. */
  deleteModel(id: string) {
    return this.http.request<void>({ method: 'DELETE', path: `/v1/creator/items/models/${encodeURIComponent(id)}` });
  }
}
