import type { HttpClient } from './_shared.js';
import type {
  PredictionOrder, PredictionOrderInput, PredictionShape, PredictionSide, PredictionVenue, PredictionVenueChoice,
} from './vault-markets-predictions.js';
import type {
  CreateVaultMarketPredictionComboRfqQuoteResponse,
  CreateVaultMarketPredictionForecasterFollowResponse,
  ListVaultMarketPredictionFollowingResponse,
  ListVaultMarketPredictionProposalListedItem,
  ListVaultMarketPredictionProposalListedResponse,
} from '../generated/api-types.js';

// ─── Vault Markets prediction markets, round 14 (Q1) ────────────────────────
//
// Still `client.vaultMarkets.predictions` (VaultMarketsPredictionsResource
// extends this base): bucket-set netting (split / merge / convert), combos
// by request for quote, market proposals, discussion threads, forecaster
// profiles, forecasts, leaderboards and follows, history and the trade tape,
// order amendments, closing positions and batches.
//
// `venue` is 'paper' (practice, PLAY MONEY ONLY) or 'live' (REAL MONEY at the
// registered venue; 503 with `error.details.missing` until one is). Money is
// integer CENTS. A probability is the market's own price, display only.
//
// Two endpoints are text/event-stream connections that stay open, so they
// have no method here: read them with `fetch` or an EventSource.
//   GET /v1/vault-markets/predictions/stream?markets=id,id   up to 50 markets'
//       pm_depth / pm_trades / pm_probability / pm_status / pm_settlement,
//       each carrying its marketId (`history()` / `market()` are snapshots)
//   GET /v1/vault-markets/predictions/me/stream               your own pm_order,
//       pm_fill, pm_position, pm_combo, pm_conversion events (`orders()` /
//       `positions()` are snapshots)

export type PredictionConversionKind = 'split' | 'merge' | 'convert';

/* ── Netting ── */

export interface PredictionEventRisk {
  costCents: number; guaranteedCents: number; bestCents: number; worstLossCents: number; bestGainCents: number; grossAtRiskCents: number; nettedCents: number;
}

export interface PredictionEvent {
  eventId: string;
  expiryDay: string;
  seriesCode: string;
  unit: 'cents' | 'points';
  venue: PredictionVenue;
  playMoney: boolean;
  /** A full set of buckets: merge / split / convert are possible. */
  bucketSet: boolean;
  markets: Array<{ id: string; ticker: string; title: string; shape: PredictionShape; strike: number | null; strikeLow: number | null; strikeHigh: number | null; status: string; yes: number; no: number; costCents: number }>;
  risk: PredictionEventRisk;
  mergeableSets: number;
  conversions: { split: string; merge: string; convert: string } | null;
  note: string;
}

export interface PredictionConversion {
  id: string; eventId: string; venue: PredictionVenue; playMoney: boolean; kind: PredictionConversionKind; sets: number; fromMarketId: string | null;
  legs: Array<{ marketId: string; side: PredictionSide; delta: number; costCents: number }>;
  cashCents: number; lockCents: number; realizedCents: number; status: 'pending' | 'done' | 'rejected'; reason: string | null; createdAt: string; doneAt: string | null;
}
export interface PredictionConversionList { data: PredictionConversion[] }
export interface PredictionConversionResult { conversion: PredictionConversion; event: PredictionEvent }
export interface PredictionConversionInput { eventId: string; kind: PredictionConversionKind; sets: number; fromMarketId?: string | null; venue?: PredictionVenueChoice; clientId?: string }

/* ── Combos ── */

export interface PredictionComboLegInput { marketId: string; side: PredictionSide }
export interface PredictionComboQuote { id: string; priceCents: number; firmUntil: string; status: string; firm: boolean; yours: boolean; withinLimit: boolean | null }
export interface PredictionComboRfq {
  id: string; venue: PredictionVenue; playMoney: boolean;
  legs: Array<{ marketId: string; side: PredictionSide; ticker: string | null; title: string | null; probBps: number | null }>;
  contracts: number; fairBps: number | null; status: 'open' | 'accepted' | 'expired' | 'cancelled'; expiresAt: string; comboId: string | null;
  mine: boolean; limitCents: number | null; quotes: PredictionComboQuote[]; createdAt: string; words?: string;
}
export interface PredictionComboRfqList { data: PredictionComboRfq[] }
export interface PredictionComboRfqInput { legs: PredictionComboLegInput[]; contracts: number; limitCents?: number | null; venue?: PredictionVenueChoice }
export type PredictionComboAnswer = CreateVaultMarketPredictionComboRfqQuoteResponse;
export interface PredictionCombo {
  id: string; venue: PredictionVenue; playMoney: boolean; role: 'buyer' | 'maker' | null; contracts: number; priceCents: number; priceBps: number;
  buyerStakeCents: number; makerStakeCents: number; potCents: number; feeCents: number; yourStakeCents: number | null;
  legs: Array<{ marketId: string; side: PredictionSide; ticker: string | null; title: string | null; probBps: number | null; outcome: 'yes' | 'no' | 'void' | null }>;
  adjustments: Array<Record<string, unknown>>; status: 'open' | 'won' | 'lost' | 'void'; payoutCents: number | null; youWon: boolean | null;
  settledAt: string | null; createdAt: string; rule: string;
}
export interface PredictionComboList { data: PredictionCombo[] }

/* ── Proposals ── */

export type PredictionProposalShape = 'close_above' | 'close_below' | 'range' | 'touch';
export interface PredictionProposalInput {
  underlyingKind: 'index' | 'book_key';
  /** An index slug, or a book key (variantId:condition:gradeKey). */
  underlyingRef: string;
  shape: PredictionProposalShape;
  strike?: number | null;
  strikeLow?: number | null;
  strikeHigh?: number | null;
  expiryDay: string;
  note?: string | null;
}
export interface PredictionProposalCheck { ok: boolean; problems: string[]; underlyingName: string | null; referenceValue: number | null }
export interface PredictionProposal {
  id: string; underlyingKind: 'index' | 'book_key'; underlyingRef: string; underlyingName: string | null; shape: PredictionProposalShape;
  strike: number | null; strikeLow: number | null; strikeHigh: number | null; expiryDay: string; note: string | null; referenceValue: number | null;
  problems: string[]; status: 'pending' | 'approved' | 'rejected' | 'listed' | 'withdrawn'; decisionNote: string | null; reviewedAt: string | null;
  marketId: string | null; seriesId: string | null; createdAt: string; earns: string;
}
export interface PredictionProposalList { data: PredictionProposal[] }
export type PredictionListedProposal = ListVaultMarketPredictionProposalListedItem;
export type PredictionListedProposalList = ListVaultMarketPredictionProposalListedResponse;

/* ── Discussion ── */

export interface PredictionComment {
  id: string; marketId: string | null; seriesId: string | null; parentId: string | null; body: string; status: 'visible' | 'hidden' | 'removed';
  author: { name: string | null; forecasterId: string | null; holds: PredictionSide | null }; mine: boolean; createdAt: string; editedAt: string | null;
  replies?: PredictionComment[];
}
export interface PredictionCommentList { data: PredictionComment[] }
export interface PredictionCommentInput { marketId?: string | null; seriesId?: string | null; parentId?: string | null; body: string }

/* ── Forecasters ── */

export type PredictionBoardPeriod = 'week' | 'month' | 'all';
export type PredictionBoardMetric = 'pnl' | 'accuracy' | 'brier';
export interface PredictionForecasterSelf { displayName: string | null; public: boolean; publicSince: string | null; followers: number }
export interface PredictionForecast { marketId: string; title?: string; probabilityBps: number; note: string | null; updatedAt?: string; marketStatus?: string; outcome?: string | null }
export interface PredictionForecastList { data: PredictionForecast[] }
export interface PredictionMarketForecasts { count: number; medianBps: number | null; note: string }
export interface PredictionScore { pnlCents: number; settled: number; accuracyBps: number | null; forecasts: number; brier: number | null }
export interface PredictionLeaderboard {
  period: PredictionBoardPeriod; metric: PredictionBoardMetric; venue: 'live' | 'paper'; playMoney: boolean;
  rows: Array<PredictionScore & { rank: number; forecasterId: string; displayName: string }>;
  note: string;
}
export interface PredictionForecaster {
  forecasterId: string; displayName: string; publicSince: string; followers: number; following: boolean; you: boolean;
  allTime: PredictionScore; thisMonth: PredictionScore;
  open: Array<{ marketId: string; title: string; side: PredictionSide; expiryDay: string }>;
  recent: Array<{ marketId: string; title: string; side: PredictionSide | null; outcome: string; settledAt: string }>;
  copyWatch: string;
}
export type PredictionFollow = CreateVaultMarketPredictionForecasterFollowResponse;
export type PredictionFollowingList = ListVaultMarketPredictionFollowingResponse;

/* ── History ── */

export interface PredictionHistoryPoint { t: string; probabilityBps: number | null; yesBidCents: number | null; yesAskCents: number | null; volumeContracts: number; openInterest: number }
export interface PredictionCandle { t: string; open: number; high: number; low: number; close: number; volume: number }
export interface PredictionHistory {
  marketId: string; venue: PredictionVenue; playMoney: boolean; range: '1d' | '1w' | '1m' | 'all'; bucketMinutes: number;
  points: PredictionHistoryPoint[]; candles: PredictionCandle[];
  now: { probabilityBps: number | null; basis: string; quality: 'C'; yesBidCents: number | null; yesAskCents: number | null; lastYesCents: number | null; volumeContracts: number; openInterest: number; volume24hContracts: number };
  note: string;
}
export interface PredictionTape {
  items: Array<{ seq: number; yesPriceCents: number; noPriceCents: number; contracts: number; takerSide: PredictionSide; venue: PredictionVenue; playMoney: boolean; kind: string; at: string }>;
  nextBefore: number | null;
}

/* ── Orders ── */

export interface PredictionAmendedOrder extends PredictionOrder { keptPriority: boolean }
export interface PredictionBatchOrders { placed: number; results: Array<{ ok: boolean; order: PredictionOrder | null; error: string | null; code?: string | null; clientOrderId: string | null }> }
export interface PredictionBatchCancel { cancelled: number; results: Array<{ id: string; ok: boolean; order: PredictionOrder | null; error: string | null }> }
export interface PredictionCloseAll { closed: number; results: Array<{ marketId: string; title: string; ok: boolean; order: PredictionOrder | null; error: string | null }> }

const enc = encodeURIComponent;

/** The round-14 methods of `client.vaultMarkets.predictions`. */
export class VaultMarketsPredictionsQ1Base {
  constructor(protected http: HttpClient) {}

  /* ── Netting ── */

  /** One expiry's markets, my holdings, the real worst / best case, and what conversions it allows. */
  event(eventId: string, params?: { venue?: PredictionVenueChoice }) {
    return this.http.request<PredictionEvent>({ method: 'GET', path: `/v1/vault-markets/predictions/events/${enc(eventId)}`, query: params });
  }

  conversions() {
    return this.http.request<PredictionConversionList>({ method: 'GET', path: '/v1/vault-markets/predictions/conversions' });
  }

  /** Split, merge or convert a full bucket set. */
  convert(input: PredictionConversionInput) {
    return this.http.request<PredictionConversionResult>({ method: 'POST', path: '/v1/vault-markets/predictions/conversions', body: input });
  }

  /* ── Combos ── */

  comboRfqs(params?: { venue?: 'paper' | 'live' | 'all'; limit?: number }) {
    return this.http.request<PredictionComboRfqList>({ method: 'GET', path: '/v1/vault-markets/predictions/combos/rfqs', query: params });
  }

  comboRfq(rfqId: string) {
    return this.http.request<PredictionComboRfq>({ method: 'GET', path: `/v1/vault-markets/predictions/combos/rfqs/${enc(rfqId)}` });
  }

  /** Ask makers for a price on a combo (2 to 6 legs on different underlyings). */
  requestCombo(input: PredictionComboRfqInput) {
    return this.http.request<PredictionComboRfq>({ method: 'POST', path: '/v1/vault-markets/predictions/combos/rfqs', body: input });
  }

  /** Answer a combo request with a firm price a contract (makers). */
  quoteCombo(rfqId: string, priceCents: number) {
    return this.http.request<PredictionComboAnswer>({ method: 'POST', path: `/v1/vault-markets/predictions/combos/rfqs/${enc(rfqId)}/quotes`, body: { priceCents } });
  }

  /** Take one live, firm answer to my combo request. */
  acceptCombo(rfqId: string, quoteId: string) {
    return this.http.request<PredictionCombo>({ method: 'POST', path: `/v1/vault-markets/predictions/combos/rfqs/${enc(rfqId)}/accept`, body: { quoteId } });
  }

  cancelComboRfq(rfqId: string) {
    return this.http.request<PredictionComboRfq>({ method: 'POST', path: `/v1/vault-markets/predictions/combos/rfqs/${enc(rfqId)}/cancel` });
  }

  combos(params?: { status?: 'open' | 'settled' | 'all'; limit?: number }) {
    return this.http.request<PredictionComboList>({ method: 'GET', path: '/v1/vault-markets/predictions/combos', query: params });
  }

  myComboRfqs() {
    return this.http.request<PredictionComboRfqList>({ method: 'GET', path: '/v1/vault-markets/predictions/combos/my-rfqs' });
  }

  combo(comboId: string) {
    return this.http.request<PredictionCombo>({ method: 'GET', path: `/v1/vault-markets/predictions/combos/${enc(comboId)}` });
  }

  /* ── Proposals ── */

  checkProposal(input: PredictionProposalInput) {
    return this.http.request<PredictionProposalCheck>({ method: 'POST', path: '/v1/vault-markets/predictions/proposals/check', body: input });
  }

  proposals() {
    return this.http.request<PredictionProposalList>({ method: 'GET', path: '/v1/vault-markets/predictions/proposals' });
  }

  propose(input: PredictionProposalInput) {
    return this.http.request<PredictionProposal>({ method: 'POST', path: '/v1/vault-markets/predictions/proposals', body: input });
  }

  withdrawProposal(proposalId: string) {
    return this.http.request<PredictionProposal>({ method: 'POST', path: `/v1/vault-markets/predictions/proposals/${enc(proposalId)}/withdraw` });
  }

  listedProposals() {
    return this.http.request<PredictionListedProposalList>({ method: 'GET', path: '/v1/vault-markets/predictions/proposals/listed' });
  }

  /* ── Discussion ── */

  comments(params: { marketId?: string; seriesId?: string; limit?: number }) {
    return this.http.request<PredictionCommentList>({ method: 'GET', path: '/v1/vault-markets/predictions/comments', query: params });
  }

  postComment(input: PredictionCommentInput) {
    return this.http.request<PredictionComment>({ method: 'POST', path: '/v1/vault-markets/predictions/comments', body: input });
  }

  editComment(commentId: string, body: string) {
    return this.http.request<PredictionComment>({ method: 'PATCH', path: `/v1/vault-markets/predictions/comments/${enc(commentId)}`, body: { body } });
  }

  deleteComment(commentId: string) {
    return this.http.request<{ ok: true }>({ method: 'DELETE', path: `/v1/vault-markets/predictions/comments/${enc(commentId)}` });
  }

  reportComment(commentId: string, reason: string) {
    return this.http.request<{ ok: true; reported: boolean }>({ method: 'POST', path: `/v1/vault-markets/predictions/comments/${enc(commentId)}/report`, body: { reason } });
  }

  /* ── Forecasters ── */

  forecaster() {
    return this.http.request<PredictionForecasterSelf>({ method: 'GET', path: '/v1/vault-markets/predictions/forecaster' });
  }

  setForecaster(input: { displayName?: string; public: boolean }) {
    return this.http.request<PredictionForecasterSelf>({ method: 'PUT', path: '/v1/vault-markets/predictions/forecaster', body: input });
  }

  forecasts() {
    return this.http.request<PredictionForecastList>({ method: 'GET', path: '/v1/vault-markets/predictions/forecasts' });
  }

  forecast(input: { marketId: string; probabilityPercent: number; note?: string | null }) {
    return this.http.request<PredictionForecast>({ method: 'POST', path: '/v1/vault-markets/predictions/forecasts', body: input });
  }

  marketForecasts(marketId: string) {
    return this.http.request<PredictionMarketForecasts>({ method: 'GET', path: `/v1/vault-markets/predictions/markets/${enc(marketId)}/forecasts` });
  }

  leaderboard(params?: { period?: PredictionBoardPeriod; metric?: PredictionBoardMetric; venue?: 'live' | 'paper'; limit?: number }) {
    return this.http.request<PredictionLeaderboard>({ method: 'GET', path: '/v1/vault-markets/predictions/leaderboard', query: params });
  }

  forecasterProfile(forecasterId: string) {
    return this.http.request<PredictionForecaster>({ method: 'GET', path: `/v1/vault-markets/predictions/forecasters/${enc(forecasterId)}` });
  }

  /** Copy-watch only: alerts when they open a position or forecast. Never an order. */
  follow(forecasterId: string) {
    return this.http.request<PredictionFollow>({ method: 'POST', path: `/v1/vault-markets/predictions/forecasters/${enc(forecasterId)}/follow` });
  }

  unfollow(forecasterId: string) {
    return this.http.request<PredictionFollow>({ method: 'DELETE', path: `/v1/vault-markets/predictions/forecasters/${enc(forecasterId)}/follow` });
  }

  following() {
    return this.http.request<PredictionFollowingList>({ method: 'GET', path: '/v1/vault-markets/predictions/following' });
  }

  /* ── History ── */

  history(marketId: string, params?: { range?: '1d' | '1w' | '1m' | 'all'; venue?: 'live' | 'paper'; maxPoints?: number }) {
    return this.http.request<PredictionHistory>({ method: 'GET', path: `/v1/vault-markets/predictions/markets/${enc(marketId)}/history`, query: params });
  }

  trades(marketId: string, params?: { venue?: 'live' | 'paper' | 'all'; before?: number; limit?: number }) {
    return this.http.request<PredictionTape>({ method: 'GET', path: `/v1/vault-markets/predictions/markets/${enc(marketId)}/trades`, query: params });
  }

  /* ── Orders: amend, close, batch ── */

  /** Amend a resting order; priority is kept only when the size goes down at the same price. */
  amendOrder(orderId: string, change: { priceCents?: number; quantity?: number }) {
    return this.http.request<PredictionAmendedOrder>({ method: 'POST', path: `/v1/vault-markets/predictions/orders/${enc(orderId)}/amend`, body: change });
  }

  batchOrders(orders: PredictionOrderInput[]) {
    return this.http.request<PredictionBatchOrders>({ method: 'POST', path: '/v1/vault-markets/predictions/orders/batch', body: { orders } });
  }

  batchCancel(orderIds: string[]) {
    return this.http.request<PredictionBatchCancel>({ method: 'POST', path: '/v1/vault-markets/predictions/orders/batch-cancel', body: { orderIds } });
  }

  /** Sell everything held on one market now (or at `priceCents`). */
  closePosition(input: { marketId: string; venue?: PredictionVenueChoice; priceCents?: number | null }) {
    return this.http.request<PredictionOrder>({ method: 'POST', path: '/v1/vault-markets/predictions/positions/close', body: input });
  }

  /** Sell all: every open position on a venue, or one event's. */
  closeAll(input: { venue?: PredictionVenueChoice; eventId?: string | null } = {}) {
    return this.http.request<PredictionCloseAll>({ method: 'POST', path: '/v1/vault-markets/predictions/positions/close-all', body: input });
  }
}
