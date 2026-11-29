import type { HttpClient } from './_shared.js';
import type {
  GetCreatorEarningReconcileResponse,
  GetCreatorEarningReconcileResponseRails,
  GetCreatorOverviewResponse,
  ListCreatorItemsResponse,
  ListCreatorReviewsResponse,
} from '../generated/api-types.js';

// ─── Creator Studio (scope creator:read) ──────────────────────────────────
//
// Read your shop's creations, their review decisions and what they earned
// across every rail — cash share, COSM royalties, CBX production royalties,
// creator codes — from one ledger view that stores nothing of its own.
// `reconcile()` recomputes each rail from its source ledger and says whether
// the view matches. Read only: nothing here authors, prices or moves money.

export type CreatorRail = 'cash' | 'cosm' | 'cbx';
export type CreatorEarningSource = 'item_sale' | 'classic_store' | 'vault_creator_code' | 'item_royalty' | 'card_sale' | 'resale_royalty' | 'production_royalty'
  | 'world_pass' | 'world_product' | 'world_subscription' | 'world_private_server' | 'world_paid_access' | 'world_commerce_affiliate' | 'toolbox_asset' | 'creator_rewards' | 'world_ads';
export type CreatorEarningState = 'available' | 'paid' | 'reversed';
export type CreatorItemKind = 'wearable' | 'decor' | 'model' | 'interactive' | 'classic_game' | 'card_game' | 'physical_run';
export type CreatorItemStatus = 'draft' | 'in_review' | 'changes_requested' | 'live' | 'rejected' | 'retired';
export type CreatorReviewKind = 'item' | 'interactive' | 'classic_game' | 'card_game' | 'model' | 'toolbox' | 'notification' | 'game_media';

/** Amounts are whole units as strings: cents for cash, base units for COSM and CBX. */
export interface CreatorEarningRow {
  rail: CreatorRail;
  source: CreatorEarningSource;
  sourceTable: string;
  sourceRowId: string;
  orderRef: string | null;
  productRef: string | null;
  productName: string | null;
  gross: string | null;
  shareBps: number | null;
  amount: string;
  unit: 'usd_cents' | 'cosm_base_units' | 'cbx_base_units';
  state: CreatorEarningState;
  occurredAt: string;
}

export type CreatorRailTotal = GetCreatorEarningReconcileResponseRails;
export interface CreatorSourceTotal extends CreatorRailTotal { source: CreatorEarningSource }

/** A source group (several sources at once): what Analytics › Personal and the Creator payouts ledger filter by. */
export type CreatorEarningGroup = 'creator' | 'carnival' | 'toolbox' | 'rewards' | 'physical' | 'items' | 'cards' | 'collections' | 'royalties';

/** One point of the earnings trend: net (available + paid) of a bucket on a rail, whole units as a string. */
export interface CreatorEarningTrendPoint { at: string; rail: CreatorRail; unit: string; net: string; count: number }

export interface CreatorEarningsFilter {
  rail?: CreatorRail;
  source?: CreatorEarningSource;
  /** Several sources at once; combined with `source` both must match. */
  group?: CreatorEarningGroup;
  /** One Carnival game (experience id): only the rows earned in it. */
  gameId?: string;
  state?: CreatorEarningState;
  /** ISO date-times; `from` inclusive, `to` exclusive. */
  from?: string;
  to?: string;
}

export type CreatorRecord = GetCreatorOverviewResponse;

export class CreatorStudioResource {
  constructor(private readonly http: HttpClient) {}

  /** Earnings this month and last by rail, live creations, the review queue, your publish lock and next steps. */
  overview() {
    return this.http.request<CreatorRecord>({ method: 'GET', path: '/v1/creator/overview' });
  }

  /** Every creation of your shop with status, price and what it earned. */
  items(filter: { kind?: CreatorItemKind; status?: CreatorItemStatus; rail?: 'cash' | 'cosm' } = {}) {
    return this.http.request<ListCreatorItemsResponse>({ method: 'GET', path: '/v1/creator/items', query: { ...filter } });
  }

  /** One page of the earnings ledger, newest first; `meta.totals` covers the whole filter, `meta.nextCursor` pages. */
  earnings(filter: CreatorEarningsFilter & { cursor?: string; limit?: number } = {}) {
    return this.http.request<{ data: CreatorEarningRow[]; meta?: { nextCursor: string | null; totals: { rails: CreatorRailTotal[]; sources: CreatorSourceTotal[] } } }>({
      method: 'GET', path: '/v1/creator/earnings', query: { ...filter },
    });
  }

  /** Earnings over time for a filter: net per day, week or month (UTC) and rail; `meta.totals` covers the filter. */
  earningsTrend(filter: Omit<CreatorEarningsFilter, 'state'> & { bucket?: 'day' | 'week' | 'month' } = {}) {
    return this.http.request<{ data: CreatorEarningTrendPoint[]; meta?: { bucket: string; totals: { rails: CreatorRailTotal[]; sources: CreatorSourceTotal[] } } }>({
      method: 'GET', path: '/v1/creator/earnings/trend', query: { ...filter },
    });
  }

  /** Every rail recomputed from its own ledger, side by side with the earnings view (`ok` when all match). */
  reconcile() {
    return this.http.request<GetCreatorEarningReconcileResponse>({ method: 'GET', path: '/v1/creator/earnings/reconcile' });
  }

  /** The earnings ledger for a filter as CSV text (the PDF statement is a plain authenticated fetch of the same path with format=pdf). */
  exportCsv(filter: CreatorEarningsFilter = {}) {
    return this.http.request<string>({ method: 'GET', path: '/v1/creator/earnings/export', query: { ...filter, format: 'csv' } });
  }

  /** Every submission (items, interactive objects, Classic games, card games) and its decision. */
  reviews(filter: { kind?: CreatorReviewKind; state?: 'in_review' | 'approved' | 'rejected' | 'withdrawn' | 'superseded'; limit?: number } = {}) {
    return this.http.request<ListCreatorReviewsResponse>({ method: 'GET', path: '/v1/creator/reviews', query: { ...filter } });
  }
}
