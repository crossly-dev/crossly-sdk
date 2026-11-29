import type { HttpClient, IdempotencyOpts } from './_shared.js';
import type {
  CreateVaultMarketShareAutoInvestRunResponse,
  CreateVaultMarketShareBasketBuyResponse,
  CreateVaultMarketShareSeryRoomResponse,
  CreateVaultMarketShareViewingBookingCancelResponse,
  GetVaultMarketShareSeryRoomResponse,
  IdResponse,
  ListVaultMarketShareAutoInvestRunsResponse,
} from '../generated/api-types.js';

// ─── Vault Shares, round 14: drops, auto-invest, baskets, gifts, perks ──────
//
// The base of `client.vaultMarkets.shares` (VaultMarketsSharesResource
// extends it). The drops calendar (notify me, waitlists, Crossly One early
// access to the allocation, never the price), recurring auto-invest in whole
// shares (what is too small rolls over; your money stays at the venue), theme
// baskets (a model portfolio of shares you own directly, never a fund), gifts
// through the broker-dealer or transfer agent (a register entry, never
// money), holder perks and the full price history with appraisals. Money is
// integer CENTS; quantities are whole shares.

export type ShareAllocationMode = 'fcfs' | 'pro_rata' | 'lottery';
export type ShareDropPhase = 'announced' | 'early_access' | 'requests' | 'open' | 'closed';

export interface ShareDrop {
  dropAt: string | null;
  earlyOpensAt: string | null;
  myEarlyOpensAt: string | null;
  earlyAccessMinutes: number;
  allocationMode: ShareAllocationMode;
  allocationText: string;
  perPersonCapShares: number | null;
  windowEndsAt: string | null;
  allocatedAt: string | null;
  lotterySeed: string | null;
  phase: ShareDropPhase;
  countdownTo: string | null;
  countdownLabel: string | null;
  watchers: number;
  requestedShares: number | null;
  oversubscribedBps: number | null;
  notifyMe: boolean;
  onWaitlist: boolean;
  priceNote: string;
}

export interface ShareDropCalendarItem { series: Record<string, unknown> & { id: string; code: string }; drop: ShareDrop }

export interface ShareCandle { t: string; open: number; high: number; low: number; close: number; shares: number; trades: number; notionalCents: number }
export interface ShareAppraisal { id: string; cents: number; source: 'offering' | 'independent' | 'insurance' | 'buyout' | 'exit'; appraiser: string | null; statementId: string | null; hash: string | null; note: string | null; appraisedAt: string }

export interface SharePriceHistory {
  seriesId: string;
  code: string;
  interval: '1h' | '1d' | '1w';
  offeringPriceCents: number;
  offeringAt: string | null;
  tradingSince: string | null;
  lastPriceCents: number;
  changeSinceOfferingBps: number | null;
  trades: number;
  sharesTraded: number;
  high: number | null;
  low: number | null;
  candles: ShareCandle[];
  appraisals: ShareAppraisal[];
  note: string;
}

export interface ShareUpdate { id: string; kind: string; kindText: string; title: string; body: string; mediaUrl: string | null; holdersOnly: boolean; publishedAt: string }
export interface ShareViewingDay { id: string; startsAt: string; endsAt: string; location: string; capacity: number; guestsAllowed: number; placesLeft: number; status: string; note: string | null; myBooking: { id: string; guests: number } | null }

export interface SharePerks {
  holder: boolean;
  shares: number;
  since: string | null;
  pctText: string | null;
  badge: { pin: string; alias: string; text: string } | null;
  visit: { arPath: string; worldPath: string; text: string } | null;
  viewingDays: ShareViewingDay[];
  roomOpen: boolean;
  perks: string[];
}

export type ShareRoomPost = CreateVaultMarketShareSeryRoomResponse;

export interface ShareGift {
  id: string;
  seriesId: string;
  shares: number;
  status: 'offered' | 'accepted' | 'instructed' | 'settled' | 'declined' | 'cancelled' | 'expired' | 'rejected';
  message: string | null;
  venue: string;
  direction: 'sent' | 'received' | null;
  costBasisCents: number | null;
  expiresAt: string;
  acceptedAt: string | null;
  settledAt: string | null;
  note: string | null;
  createdAt: string;
}

export interface ShareWeight { seriesId: string; weightBps: number }

export interface ShareAutoInvestPlan {
  id: string;
  venue: string;
  practice: boolean;
  targetKind: 'series' | 'basket';
  basketId: string | null;
  targets: ShareWeight[];
  amountCents: number;
  every: 'weekly' | 'monthly';
  carryCents: number;
  maxPremiumBps: number;
  rebalance: boolean;
  status: 'active' | 'paused' | 'cancelled';
  nextRunAt: string | null;
  lastRunAt: string | null;
  createdAt: string;
  note: string;
}

export interface ShareAutoInvestBody {
  amountCents: number;
  every: 'weekly' | 'monthly';
  seriesIds?: string[];
  targets?: ShareWeight[];
  basketId?: string;
  maxPremiumBps?: number;
  rebalance?: boolean;
  practice?: boolean;
  startAt?: string;
  requestId?: string;
}

export type ShareRunList = ListVaultMarketShareAutoInvestRunsResponse;
export type ShareBasketBuy = CreateVaultMarketShareBasketBuyResponse;

export type ShareRunResult = CreateVaultMarketShareAutoInvestRunResponse;

export interface ShareBasketSummary {
  id: string; slug: string; name: string; theme: string | null; description: string | null; imageUrl: string | null; status: string;
  rebalanceEvery: 'monthly' | 'quarterly'; toleranceBps: number; liveMembers: number; followers: number; myPlanId: string | null;
  lastRebalancedAt: string | null; nextRebalanceAt: string | null;
}

export interface ShareBasketDetail extends ShareBasketSummary {
  members: Array<{ seriesId: string; code: string | null; title: string | null; imageUrl: string | null; status: string | null; weightBps: number; liveWeightBps: number; priceCents: number | null; myShares: number }>;
  mine: { valueCents: number; members: Array<{ seriesId: string; shares: number; weightNowBps: number; targetBps: number }> } | null;
  note: string;
}

const id = (s: string) => encodeURIComponent(s);

export class VaultMarketsSharesPlusBase {
  constructor(protected http: HttpClient) {}

  /** The drops calendar: announced and open offerings with phase, countdown, allocation and your early access. */
  drops(params: { limit?: number } = {}) {
    return this.http.request<{ data: ShareDropCalendarItem[] }>({ method: 'GET', path: `/v1/vault-markets/shares/drops`, query: params });
  }

  /** Be told about a drop (`notify`) or join a sold-out offering's waitlist (`waitlist`). */
  watch(seriesId: string, body: { kind: 'notify' | 'waitlist'; shares?: number }, opts: IdempotencyOpts = {}) {
    return this.http.request<ShareDrop>({ method: 'POST', path: `/v1/vault-markets/shares/series/${id(seriesId)}/watch`, body, idempotencyKey: opts.idempotencyKey });
  }

  unwatch(seriesId: string, kind: 'notify' | 'waitlist', opts: IdempotencyOpts = {}) {
    return this.http.request<ShareDrop>({ method: 'POST', path: `/v1/vault-markets/shares/series/${id(seriesId)}/unwatch`, body: { kind }, idempotencyKey: opts.idempotencyKey });
  }

  /** The full price history (candles), the offering price and the appraisals. */
  history(seriesId: string, params: { interval?: '1h' | '1d' | '1w' } = {}) {
    return this.http.request<SharePriceHistory>({ method: 'GET', path: `/v1/vault-markets/shares/series/${id(seriesId)}/history`, query: params });
  }

  appraisals(seriesId: string) {
    return this.http.request<{ data: ShareAppraisal[] }>({ method: 'GET', path: `/v1/vault-markets/shares/series/${id(seriesId)}/appraisals` });
  }

  updates(seriesId: string) {
    return this.http.request<{ data: ShareUpdate[] }>({ method: 'GET', path: `/v1/vault-markets/shares/series/${id(seriesId)}/updates` });
  }

  /** Post an update on your own item's series (as its originator). */
  postUpdate(seriesId: string, body: { kind: string; title: string; body: string; mediaUrl?: string; holdersOnly?: boolean }, opts: IdempotencyOpts = {}) {
    return this.http.request<IdResponse>({ method: 'POST', path: `/v1/vault-markets/shares/series/${id(seriesId)}/updates`, body, idempotencyKey: opts.idempotencyKey });
  }

  /** Holder perks: badge, visit links, viewing days. */
  perks(seriesId: string) {
    return this.http.request<SharePerks>({ method: 'GET', path: `/v1/vault-markets/shares/series/${id(seriesId)}/perks` });
  }

  room(seriesId: string, params: { before?: string; limit?: number } = {}) {
    return this.http.request<GetVaultMarketShareSeryRoomResponse>({ method: 'GET', path: `/v1/vault-markets/shares/series/${id(seriesId)}/room`, query: params });
  }

  postToRoom(seriesId: string, body: string, opts: IdempotencyOpts = {}) {
    return this.http.request<ShareRoomPost>({ method: 'POST', path: `/v1/vault-markets/shares/series/${id(seriesId)}/room`, body: { body }, idempotencyKey: opts.idempotencyKey });
  }

  hideRoomPost(postId: string, reason: string, opts: IdempotencyOpts = {}) {
    return this.http.request<{ id: string; hidden: true }>({ method: 'POST', path: `/v1/vault-markets/shares/room/${id(postId)}/hide`, body: { reason }, idempotencyKey: opts.idempotencyKey });
  }

  bookViewing(dayId: string, body: { guests?: number } = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<{ id: string; dayId: string; guests: number; status: string; startsAt: string; location: string }>({ method: 'POST', path: `/v1/vault-markets/shares/viewings/${id(dayId)}/book`, body, idempotencyKey: opts.idempotencyKey });
  }

  cancelViewing(bookingId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<CreateVaultMarketShareViewingBookingCancelResponse>({ method: 'POST', path: `/v1/vault-markets/shares/viewing-bookings/${id(bookingId)}/cancel`, idempotencyKey: opts.idempotencyKey });
  }

  /** Your gifts, sent and received. */
  gifts() {
    return this.http.request<{ data: ShareGift[] }>({ method: 'GET', path: `/v1/vault-markets/shares/gifts` });
  }

  /** Give whole shares to someone (@handle, email or user id): a register entry through the venue, never money. */
  giveShares(seriesId: string, body: { to: string; shares: number; message?: string; requestId?: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<ShareGift>({ method: 'POST', path: `/v1/vault-markets/shares/series/${id(seriesId)}/gifts`, body, idempotencyKey: opts.idempotencyKey });
  }

  acceptGift(giftId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<ShareGift>({ method: 'POST', path: `/v1/vault-markets/shares/gifts/${id(giftId)}/accept`, idempotencyKey: opts.idempotencyKey });
  }

  declineGift(giftId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<ShareGift>({ method: 'POST', path: `/v1/vault-markets/shares/gifts/${id(giftId)}/decline`, idempotencyKey: opts.idempotencyKey });
  }

  cancelGift(giftId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<ShareGift>({ method: 'POST', path: `/v1/vault-markets/shares/gifts/${id(giftId)}/cancel`, idempotencyKey: opts.idempotencyKey });
  }

  /** Your recurring auto-invest plans. */
  autoInvestPlans() {
    return this.http.request<{ data: ShareAutoInvestPlan[] }>({ method: 'GET', path: `/v1/vault-markets/shares/auto-invest` });
  }

  startAutoInvest(body: ShareAutoInvestBody, opts: IdempotencyOpts = {}) {
    return this.http.request<ShareAutoInvestPlan>({ method: 'POST', path: `/v1/vault-markets/shares/auto-invest`, body, idempotencyKey: opts.idempotencyKey });
  }

  updateAutoInvest(planId: string, body: Partial<Omit<ShareAutoInvestBody, 'basketId' | 'practice' | 'startAt' | 'requestId'>> & { status?: 'active' | 'paused' | 'cancelled' }, opts: IdempotencyOpts = {}) {
    return this.http.request<ShareAutoInvestPlan>({ method: 'POST', path: `/v1/vault-markets/shares/auto-invest/${id(planId)}/update`, body, idempotencyKey: opts.idempotencyKey });
  }

  runAutoInvest(planId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<ShareRunResult>({ method: 'POST', path: `/v1/vault-markets/shares/auto-invest/${id(planId)}/run`, idempotencyKey: opts.idempotencyKey });
  }

  autoInvestRuns(planId: string) {
    return this.http.request<ShareRunList>({ method: 'GET', path: `/v1/vault-markets/shares/auto-invest/${id(planId)}/runs` });
  }

  /** Theme baskets: model portfolios you own directly, never a fund. */
  baskets() {
    return this.http.request<{ data: ShareBasketSummary[] }>({ method: 'GET', path: `/v1/vault-markets/shares/baskets` });
  }

  basket(idOrSlug: string) {
    return this.http.request<ShareBasketDetail>({ method: 'GET', path: `/v1/vault-markets/shares/baskets/${id(idOrSlug)}` });
  }

  buyBasket(idOrSlug: string, body: { amountCents: number; practice?: boolean; maxPremiumBps?: number; requestId?: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<ShareBasketBuy>({ method: 'POST', path: `/v1/vault-markets/shares/baskets/${id(idOrSlug)}/buy`, body, idempotencyKey: opts.idempotencyKey });
  }
}
