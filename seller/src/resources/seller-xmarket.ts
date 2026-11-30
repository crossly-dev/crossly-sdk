// ── Seller: card breaks, group buys, policy returns ──────────────────
//
// `client.breaks`, `client.groupBuys`, `client.policyReturns`.

import type { HttpClient, IdempotencyOpts } from './_shared.js';
import type {
  CreateBreakDrawResponse,
  CreateBreakResponse,
  CreateGroupBuyCancelResponse,
  CreateGroupBuyCloseResponse,
  CreateGroupBuyExtendResponse,
  CreateGroupBuyMessageResponse,
  CreatePolicyReturnReceivedResponse,
  GetBreakResponse,
  ListBreaksResponse,
  ApiOperations,
  ListPolicyReturnsResponse,
} from '../generated/api-types.js';

/** `{ data: { ok } }`, keyed on an operation so a regenerated shape name cannot break it. */
type Ok = ApiOperations['updateGroupBuy']['response'];

export interface CreateBreakInput {
  listingSlug: string;
  title: string;
  /** pick: buyers choose their spot; random: spots are drawn from the committed seed. */
  format: 'pick' | 'random';
  /** Spot names, or one per line. */
  spots: string[] | string;
  product?: string;
  streamId?: string;
}

/** Card breaks on your listings. `listings:read` / `listings:write`. */
export class BreaksResource {
  constructor(private http: HttpClient) {}

  list() {
    return this.http.request<ListBreaksResponse>({ method: 'GET', path: '/v1/breaks' });
  }

  get(id: string) {
    return this.http.request<GetBreakResponse>({ method: 'GET', path: `/v1/breaks/${encodeURIComponent(id)}` });
  }

  /** The seed is committed now and revealed at the draw. */
  create(input: CreateBreakInput, opts: IdempotencyOpts = {}) {
    return this.http.request<CreateBreakResponse>({ method: 'POST', path: '/v1/breaks', body: input, idempotencyKey: opts.idempotencyKey });
  }

  draw(id: string) {
    return this.http.request<CreateBreakDrawResponse>({ method: 'POST', path: `/v1/breaks/${encodeURIComponent(id)}/draw` });
  }

  setHits(id: string, spotId: string, hits: string) {
    return this.http.request<Ok>({ method: 'POST', path: `/v1/breaks/${encodeURIComponent(id)}/spots/${encodeURIComponent(spotId)}/hits`, body: { hits } });
  }

  opened(id: string) {
    return this.http.request<Ok>({ method: 'POST', path: `/v1/breaks/${encodeURIComponent(id)}/opened` });
  }

  /** Only before any spot is paid for; after that, refund those orders. */
  cancel(id: string) {
    return this.http.request<Ok>({ method: 'POST', path: `/v1/breaks/${encodeURIComponent(id)}/cancel` });
  }
}

/** One of your group buys. Money is integer CENTS. */
export interface SellerGroupBuy {
  id: string;
  slug: string | null;
  title: string | null;
  status: 'open' | 'settling' | 'settled' | 'released';
  endsAt: string;
  createdAt: string;
  basePriceCents: number;
  tiers: { minBuyers: number; priceCents: number }[];
  minBuyers: number;
  maxBuyers: number;
  joined: number;
  currentPriceCents: number;
  finalPriceCents: number | null;
}

/** Group buys on your listings. `listings:write`. */
export class GroupBuysResource {
  constructor(private http: HttpClient) {}

  /** Your group buys, open ones first: tiers, buyers joined, the price reached. `listings:read`. */
  list() {
    return this.http.request<{ data: SellerGroupBuy[] }>({ method: 'GET', path: '/v1/group-buys' });
  }

  /**
   * Start one. The full body: tiers by committed quantity, goal, minimum, per-buyer max, deadline, payment mode,
   * goal-miss policy, visibility, placement, share copy. The original body (tiers by buyer count) still works.
   */
  create(input: GroupBuyCreateInput | { listingSlug: string; tiers: { minBuyers: number; priceCents: number }[]; minBuyers: number; days: number }, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: { id: string; linkToken?: string | null } }>({ method: 'POST', path: '/v1/group-buys', body: input, idempotencyKey: opts.idempotencyKey });
  }

  /** The status page: progress per tier, committed buyers (masked), time left, revenue, the activity feed. */
  get(id: string) {
    return this.http.request<{ data: GroupBuyStatus }>({ method: 'GET', path: `/v1/group-buys/${encodeURIComponent(id)}` });
  }

  /** Edit. Structure (tiers, goal, minimum, payment mode, goal-miss) locks once someone commits. */
  update(id: string, patch: Partial<Omit<GroupBuyCreateInput, 'listingSlug' | 'endsAt' | 'days'>>) {
    return this.http.request<Ok>({ method: 'PATCH', path: `/v1/group-buys/${encodeURIComponent(id)}`, body: patch });
  }

  extend(id: string, days: number, opts: IdempotencyOpts = {}) {
    return this.http.request<CreateGroupBuyExtendResponse>({ method: 'POST', path: `/v1/group-buys/${encodeURIComponent(id)}/extend`, body: { days }, idempotencyKey: opts.idempotencyKey });
  }

  /** Close now at the price reached. */
  close(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<CreateGroupBuyCloseResponse>({ method: 'POST', path: `/v1/group-buys/${encodeURIComponent(id)}/close`, idempotencyKey: opts.idempotencyKey });
  }

  /** Cancel: every hold released, every charge refunded. */
  cancel(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<CreateGroupBuyCancelResponse>({ method: 'POST', path: `/v1/group-buys/${encodeURIComponent(id)}/cancel`, idempotencyKey: opts.idempotencyKey });
  }

  /** Notify every committed buyer. */
  message(id: string, input: { title: string; body: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<CreateGroupBuyMessageResponse>({ method: 'POST', path: `/v1/group-buys/${encodeURIComponent(id)}/message`, body: input, idempotencyKey: opts.idempotencyKey });
  }

  /** Participants as CSV (quantity, status, amounts, ship-to). `orders:read`. */
  participantsCsv(id: string) {
    return this.http.request<string>({ method: 'GET', path: `/v1/group-buys/${encodeURIComponent(id)}/participants.csv` });
  }
}

export interface GroupBuyCreateInput {
  listingSlug: string;
  title?: string | null;
  description?: string | null;
  tiers: { minQty: number; priceCents: number }[];
  goalQty?: number | null;
  minQtyToProceed?: number;
  perBuyerMax?: number;
  endsAt?: string | null;
  days?: number;
  paymentMode?: 'authorize' | 'pay_refund';
  goalMiss?: 'cancel' | 'proceed' | 'extend_once';
  extendDays?: number;
  visibility?: 'public' | 'followers' | 'loyalty_tier' | 'link';
  visibilityTierId?: string | null;
  placement?: { storefront: boolean; site: boolean; marketplace: boolean; pinned: boolean };
  shareCopy?: string | null;
  shareImageUrl?: string | null;
}

export interface GroupBuyStatus {
  id: string;
  slug: string | null;
  title: string | null;
  status: string;
  endsAt: string;
  msLeft: number;
  basePriceCents: number;
  tiers: { minQty: number; priceCents: number }[];
  progress: { minQty: number; priceCents: number; reached: boolean; remaining: number; pct: number }[];
  goalQty: number;
  minQtyToProceed: number;
  perBuyerMax: number;
  paymentMode: string;
  goalMiss: string;
  visibility: string;
  committedQty: number;
  buyers: number;
  currentPriceCents: number;
  revenueAtCurrentCents: number;
  linkToken: string | null;
  participants: { id: string; buyer: string; quantity: number; status: string; joinedAt: string }[];
  events: { id: string; kind: string; data: Record<string, unknown>; createdAt: string }[];
}

/** Returns Crossly buyers open under your policy or try at home. `orders:*`. */
export class PolicyReturnsResource {
  constructor(private http: HttpClient) {}

  list(params: { orderId?: string } = {}) {
    return this.http.request<ListPolicyReturnsResponse>({ method: 'GET', path: '/v1/policy-returns', query: params });
  }

  /** Refunds the buyer, less the restocking or try fee you keep. */
  received(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<CreatePolicyReturnReceivedResponse>({ method: 'POST', path: `/v1/policy-returns/${encodeURIComponent(id)}/received`, idempotencyKey: opts.idempotencyKey });
  }
}
