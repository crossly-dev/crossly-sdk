import type { HttpClient } from './_shared.js';
import type {
  CreateWorldMeReceiptRefundResponse,
  DeleteSpatialSceneGrantResponse,
  GetToolboxAssetRatingResponseDataItems,
  UpdateToolboxAssetRatingMineResponse,
} from '../generated/api-types.js';

// ─── Crossly Toolbox: the creator asset store ─────────────────────────
//
// Studio's Toolbox panel, for CI and agents (docs/creator/04 §3, 05 §3.7):
// search approved models, scripts, sounds, images and packages, insert one
// into a place you can edit, buy a paid asset, and publish your own.
//
// Money and licence rules: free sharing is the default; a paid asset earns its
// author 80% of net. Buying one is a LICENCE to use it in experiences you own —
// not to resell or redistribute it, including inside another Toolbox asset.
// Refunds: within 14 days, and only while no published version of yours uses
// it. Paying always happens on Crossly by a person: `purchase` opens the
// checkout and returns its `checkoutUrl`; it never charges anything itself.
// Every published version goes through moderation (scans, then the review desk).
// Scopes: toolbox:read (browse, insert, buy, refund, library, your assets and
// sales), toolbox:write (publish, update, retire). Publishing paid assets needs
// a Pro plan or higher and a verified identity.

export type ToolboxKind = 'model' | 'script' | 'sound' | 'image' | 'package' | 'animation';

export interface ToolboxPersonRef {
  userId: string;
  handle: string | null;
  displayName: string | null;
}

export interface ToolboxAssetCard {
  id: string;
  kind: ToolboxKind;
  name: string;
  description: string;
  tags: string[];
  /** Whole cents; 0 = free. */
  priceCents: number;
  author: ToolboxPersonRef;
  installs: number;
  /** Average stars (null before the first rating) and how many. */
  rating?: { average: number | null; count: number };
  thumbnailUrl: string | null;
  version: number;
  updatedAt: string;
  /** You may insert it now: free, your own, or licensed. */
  owned: boolean;
}

export interface ToolboxCredit {
  assetId: string;
  name: string;
  authorUserId: string;
  versionNumber: number | null;
  priceCents: number;
}

export interface ToolboxAssetDetail extends ToolboxAssetCard {
  status: 'in_review' | 'approved' | 'rejected' | 'retired';
  versions: Array<{ number: number; notes: string; reviewState: string; createdAt: string }>;
  credits: ToolboxCredit[];
  licence: string;
  nodeCount: number;
  hasScripts: boolean;
  classes: Record<string, number>;
  purchase: { id: string; status: string; paidAt: string | null; refundableUntil: string | null } | null;
}

/** Place JSON (crossly-place/1 node). */
export interface ToolboxPlaceNode {
  class: string;
  name?: string;
  props?: Record<string, unknown>;
  attributes?: Record<string, unknown>;
  tags?: string[];
  children?: ToolboxPlaceNode[];
}

export interface ToolboxUse {
  /** The asset's nodes, stamped with ToolboxAssetId/ToolboxVersion, ready to insert. */
  nodes: ToolboxPlaceNode[];
  version: number;
  credits: ToolboxCredit[];
  /** Set when `insert: true` put them into the place (the co-editing session's seq). */
  inserted: { seq: number } | null;
}

export interface ToolboxPurchase {
  id: string;
  status: 'open' | 'paying' | 'paid' | 'cancelled' | 'expired' | 'refunded' | 'revoked';
  asset: { id: string; name: string; kind: ToolboxKind; author: ToolboxPersonRef };
  priceCents: number;
  taxCents: number;
  totalCents: number;
  currency: string;
  authorSharePct: number;
  expiresAt: string;
  /** Where a person pays (Crossly checkout). */
  checkoutUrl: string;
}

export interface ToolboxLibraryEntry {
  asset: ToolboxAssetCard;
  licence: 'free' | 'purchased' | 'own';
  purchase: Record<string, unknown> | null;
  lastUsedAt: string | null;
}

export interface ToolboxAuthorAsset extends ToolboxAssetCard {
  status: 'in_review' | 'approved' | 'rejected' | 'retired';
  latestVersion: { number: number; reviewState: string; reviewNote: string | null };
  earningsCents: number;
}

export interface ToolboxSale {
  purchaseId: string;
  asset: { id: string; name: string };
  grossCents: number;
  netCents: number;
  authorCents: number;
  status: string;
  paidAt: string | null;
}

export interface ToolboxPage<T> {
  data: T[];
  pagination?: { limit?: number; nextCursor?: string | null; hasMore?: boolean };
}

/** Named page types (the v1 parity scanner reads the request generic and cannot see through nested `<…>`). */
export type ToolboxAssetPage = ToolboxPage<ToolboxAssetCard>;
export type ToolboxSalesPage = ToolboxPage<ToolboxSale>;

export interface ToolboxPublishInput {
  kind: ToolboxKind;
  name: string;
  description?: string;
  tags?: string[];
  /** Whole cents; 0 or omitted = free. Paid: 50–50000. */
  priceCents?: number;
  payload: { nodes: ToolboxPlaceNode[] };
  notes?: string;
  thumbnailUrl?: string;
}

export interface ToolboxSearch {
  q?: string;
  kind?: ToolboxKind;
  price?: 'free' | 'paid' | 'all';
  sort?: 'popular' | 'new' | 'price' | 'top_rated';
  /** Only assets averaging at least this many stars. */
  minRating?: number;
  cursor?: string;
  limit?: number;
}

const e = encodeURIComponent;

export type ToolboxRating = GetToolboxAssetRatingResponseDataItems;
export interface ToolboxRatings {
  average: number | null;
  count: number;
  breakdown: Record<'1' | '2' | '3' | '4' | '5', number>;
  mine: ToolboxRating | null;
  canRate: boolean;
  items: ToolboxRating[];
}

export class ToolboxResource {
  constructor(private readonly http: HttpClient) {}

  /** Approved assets, searchable by text, kind and price. */
  search(q: ToolboxSearch = {}) {
    return this.http.request<ToolboxAssetPage>({ method: 'GET', path: '/v1/toolbox/assets', query: q });
  }

  /** One asset: versions, credits (assets it includes), licence, contents summary, your purchase. */
  asset(assetId: string) {
    return this.http.request<{ data: ToolboxAssetDetail }>({ method: 'GET', path: `/v1/toolbox/assets/${e(assetId)}` });
  }

  /**
   * Get an asset's nodes for a place you can edit (free, your own, or
   * licensed to the experience's owner). With `insert: true` they are inserted
   * into the place (under `parentId`, default Workspace) as a co-editing op.
   */
  use(assetId: string, input: { experienceId: string; placeId: string; parentId?: string; insert?: boolean }) {
    return this.http.request<{ data: ToolboxUse }>({ method: 'POST', path: `/v1/toolbox/assets/${e(assetId)}/use`, body: input });
  }

  /** Open a Crossly checkout for a paid asset; a person pays at `checkoutUrl`. */
  purchase(assetId: string, opts: { idempotencyKey?: string } = {}) {
    return this.http.request<{ data: ToolboxPurchase }>({ method: 'POST', path: `/v1/toolbox/assets/${e(assetId)}/purchase`, body: {}, idempotencyKey: opts.idempotencyKey });
  }

  /** Ratings: average stars, breakdown 1–5, recent reviews, yours, and whether you may rate it. */
  ratings(assetId: string) {
    return this.http.request<{ data: ToolboxRatings }>({ method: 'GET', path: `/v1/toolbox/assets/${e(assetId)}/ratings` });
  }

  /** Rate an asset you bought or installed (not your own): 1–5 stars and an optional review. */
  rate(assetId: string, input: { stars: number; body?: string }) {
    return this.http.request<UpdateToolboxAssetRatingMineResponse>({ method: 'PUT', path: `/v1/toolbox/assets/${e(assetId)}/ratings/mine`, body: input });
  }

  unrate(assetId: string) {
    return this.http.request<DeleteSpatialSceneGrantResponse>({ method: 'DELETE', path: `/v1/toolbox/assets/${e(assetId)}/ratings/mine` });
  }

  getPurchase(purchaseId: string) {
    return this.http.request<{ data: ToolboxPurchase }>({ method: 'GET', path: `/v1/toolbox/purchases/${e(purchaseId)}` });
  }

  /** Refund a purchase: within 14 days and only while no published version of yours uses the asset. */
  refund(purchaseId: string, reason?: string) {
    return this.http.request<CreateWorldMeReceiptRefundResponse>({ method: 'POST', path: `/v1/toolbox/purchases/${e(purchaseId)}/refund`, body: reason ? { reason } : {} });
  }

  /** Everything you may insert: free assets you used, licences you bought, your own. */
  library() {
    return this.http.request<{ data: ToolboxLibraryEntry[] }>({ method: 'GET', path: '/v1/toolbox/library' });
  }

  /** Assets you authored, with review state and earnings. */
  mine() {
    return this.http.request<{ data: ToolboxAuthorAsset[] }>({ method: 'GET', path: '/v1/toolbox/mine' });
  }

  /** Publish a new asset (its first version goes to moderation). */
  publish(input: ToolboxPublishInput, opts: { idempotencyKey?: string } = {}) {
    return this.http.request<{ data: ToolboxAuthorAsset }>({ method: 'POST', path: '/v1/toolbox/assets', body: input, idempotencyKey: opts.idempotencyKey, timeoutMs: 120_000 });
  }

  /** Change name, description, tags, price (whole cents) or thumbnail. */
  update(assetId: string, patch: { name?: string; description?: string; tags?: string[]; priceCents?: number; thumbnailUrl?: string | null }) {
    return this.http.request<{ data: ToolboxAuthorAsset }>({ method: 'PATCH', path: `/v1/toolbox/assets/${e(assetId)}`, body: patch });
  }

  /** Publish a new version (moderated; the approved one stays live meanwhile). */
  newVersion(assetId: string, input: { payload: { nodes: ToolboxPlaceNode[] }; notes?: string }) {
    return this.http.request<{ data: ToolboxAuthorAsset }>({ method: 'POST', path: `/v1/toolbox/assets/${e(assetId)}/versions`, body: input, timeoutMs: 120_000 });
  }

  /** Take an asset off the Toolbox (existing licences and inserted copies keep working). */
  retire(assetId: string) {
    return this.http.request<{ data: ToolboxAuthorAsset }>({ method: 'POST', path: `/v1/toolbox/assets/${e(assetId)}/retire`, body: {} });
  }

  /** Sales of your assets: gross, net and your 80% share, newest first. */
  sales(opts: { cursor?: string; limit?: number } = {}) {
    return this.http.request<ToolboxSalesPage>({ method: 'GET', path: '/v1/toolbox/sales', query: opts });
  }
}
