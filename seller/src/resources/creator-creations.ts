import type { HttpClient } from './_shared.js';
import type {
  CreateCreatorImportCommitResponse,
  CreatorReviewResponse,
  GetCreatorCollectionResponse,
  GetCreatorCreationResponse,
  GetCreatorImportResponse,
  GetCreatorMintingResponse,
  GetCreatorTemplateResponse,
  ListCreatorCreationReviewsResponse,
  ListCreatorCreationsResponse,
} from '../generated/api-types.js';

// ─── Creator Studio › Creations and Minting ──────────────────────────────
//
// One list of everything you made (wearables, 3D objects, decor, interactive
// objects, each card of your card sets, Classic and card games), one detail
// per creation (status timeline, files, where it sells, sales, buyer reviews,
// mint status), the Minting rows, buyer-review management and template
// uploads that create drafts. Reads need creator:read; review management and
// uploads need items:write (replying and committing also the paid plan).
// Nothing here spends, mints or deploys; submit() sends a creation to review.

export type CreationFormat = 'wearable' | 'model' | 'decor' | 'interactive' | 'card' | 'classic_game' | 'card_game';
export type CreationKind = 'item' | 'card' | 'decor' | 'interactive' | 'game';
export type CreationStatus = 'draft' | 'in_review' | 'changes_requested' | 'live' | 'paused' | 'rejected' | 'retired';
export type CreationImportFormat = 'wearable' | 'model' | 'decor' | 'interactive' | 'card_set' | 'card_game';
export type CreationRecord = Record<string, unknown>;

export interface CreationsFilter {
  kind?: CreationKind;
  format?: CreationFormat;
  status?: CreationStatus;
  /** A collection id: set-<uuid>, launch-<uuid> or <chain>-<contract>. */
  collection?: string;
  q?: string;
}

/** One holder perk a collection promises (R-studio-15). */
export type CollectionHolderPerkInput =
  | { type: 'percent_off'; percent: number; note?: string | null }
  | { type: 'early_access'; hours: number; note?: string | null }
  | { type: 'world_item'; creationRef: string; name: string; note?: string | null }
  | { type: 'loyalty_tier'; tierId: string; tierName: string; note?: string | null };

export interface CollectionPerksRecord {
  collectionId: string;
  launchId: string | null;
  perks: CollectionHolderPerkInput[];
  editable: boolean;
  reason: string | null;
  /** Stored perks that no longer apply, left out of `perks`: a loyalty tier the club no longer has. */
  notices?: Array<{ code: 'loyalty_tier_missing'; perk: CollectionHolderPerkInput; message: string }>;
}

const seg = (s: string) => encodeURIComponent(s);

export class CreatorCreationsResource {
  constructor(private readonly http: HttpClient) {}

  /** Every creation, newest first. */
  list(filter: CreationsFilter = {}) {
    return this.http.request<ListCreatorCreationsResponse>({ method: 'GET', path: '/v1/creator/creations', query: { ...filter } });
  }

  /** One creation with its timeline, files, sold-in, sales, reviews and mint status. */
  get(format: CreationFormat, id: string) {
    return this.http.request<GetCreatorCreationResponse>({ method: 'GET', path: `/v1/creator/creations/${seg(format)}/${seg(id)}` });
  }

  /** Buyer reviews of one creation, newest first. */
  reviews(format: CreationFormat, id: string, opts: { cursor?: string; limit?: number } = {}) {
    return this.http.request<ListCreatorCreationReviewsResponse>({ method: 'GET', path: `/v1/creator/creations/${seg(format)}/${seg(id)}/reviews`, query: { ...opts } });
  }

  /**
   * Send one creation to review through its format's own submit (a card goes with its whole set). A wearable uses the
   * preview saved on its draft unless you pass one. Games are published with world-kit, not here.
   */
  submit(format: CreationFormat, id: string, body: { previewImageUrl?: string } = {}) {
    return this.http.request<{ data: { ref: string; format: CreationFormat; id: string; result: CreationRecord } }>({ method: 'POST', path: `/v1/creator/creations/${seg(format)}/${seg(id)}/submit`, body });
  }

  /** Where one creation stands: status, the reviewer's last note and its status timeline. */
  status(format: CreationFormat, id: string) {
    return this.http.request<{ data: { ref: string; status: CreationStatus; reviewNote: string | null; updatedAt: string; timeline: CreationRecord[] } }>({ method: 'GET', path: `/v1/creator/creations/${seg(format)}/${seg(id)}/status` });
  }

  replyToReview(reviewId: string, reply: string) {
    return this.http.request<CreatorReviewResponse>({ method: 'POST', path: `/v1/creator/reviews/${seg(reviewId)}/reply`, body: { reply } });
  }

  hideReview(reviewId: string, reason?: string) {
    return this.http.request<CreatorReviewResponse>({ method: 'POST', path: `/v1/creator/reviews/${seg(reviewId)}/hide`, body: reason ? { reason } : {} });
  }

  unhideReview(reviewId: string) {
    return this.http.request<CreatorReviewResponse>({ method: 'POST', path: `/v1/creator/reviews/${seg(reviewId)}/unhide`, body: {} });
  }

  reportReview(reviewId: string, reason: string) {
    return this.http.request<CreatorReviewResponse>({ method: 'POST', path: `/v1/creator/reviews/${seg(reviewId)}/report`, body: { reason } });
  }

  /** Everything you take on chain, as collection rows with a six-stage status. */
  minting() {
    return this.http.request<GetCreatorMintingResponse>({ method: 'GET', path: '/v1/creator/minting' });
  }

  /** One collection (set-<uuid>, launch-<uuid> or <chain>-<contract>): road, launch, sales, holders, cards, earnings, perks. */
  collection(collectionId: string) {
    return this.http.request<GetCreatorCollectionResponse>({ method: 'GET', path: `/v1/creator/collections/${seg(collectionId)}` });
  }

  /** A collection's holder perks, whether they can be edited, and why not (no launch yet, a claimed contract). */
  collectionPerks(collectionId: string) {
    return this.http.request<{ data: CollectionPerksRecord }>({ method: 'GET', path: `/v1/creator/collections/${seg(collectionId)}/perks` });
  }

  /**
   * Replace a collection's holder perks (at most one of each type): percent_off { percent 1-50 } at your own shop,
   * early_access { hours 1-720 }, world_item { creationRef, name }, loyalty_tier { tierId, tierName }; each with an
   * optional note. Needs listings:write or items:write; 409 when the collection has no launch yet.
   */
  setCollectionPerks(collectionId: string, perks: CollectionHolderPerkInput[]) {
    return this.http.request<{ data: CollectionPerksRecord }>({ method: 'PUT', path: `/v1/creator/collections/${seg(collectionId)}/perks`, body: { perks } });
  }

  /**
   * The template files for a format, as text. The same template as a .zip is `GET /v1/creator/templates/:format/zip`
   * (binary: a plain authenticated fetch; the SDK decodes bodies as text).
   */
  template(format: CreationImportFormat) {
    return this.http.request<GetCreatorTemplateResponse>({ method: 'GET', path: `/v1/creator/templates/${seg(format)}` });
  }

  /** Validate a filled-in template: issues (file, line, column) and a preview. Creates nothing. */
  validateImport(body: { manifest: string; texts?: Record<string, string>; paths?: string[] }) {
    return this.http.request<GetCreatorImportResponse>({ method: 'POST', path: '/v1/creator/imports', body });
  }

  getImport(id: string) {
    return this.http.request<GetCreatorImportResponse>({ method: 'GET', path: `/v1/creator/imports/${seg(id)}` });
  }

  /** Create the drafts of a validated upload (drafts only). */
  commitImport(id: string) {
    return this.http.request<CreateCreatorImportCommitResponse>({ method: 'POST', path: `/v1/creator/imports/${seg(id)}/commit`, body: {} });
  }
}
