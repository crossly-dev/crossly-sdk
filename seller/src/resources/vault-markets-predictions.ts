import { VaultMarketsPredictionsQ1Base } from './vault-markets-predictions-q1.js';
import type {
  CreateVaultMarketPredictionAccountResponse,
  CreateVaultMarketPredictionSettlementDisputeResponse,
  CreateVaultMarketPredictionTermResponse,
  CreateVaultMarketProOrderCancelAllResponse,
} from '../generated/api-types.js';

// ─── Vault Markets prediction markets: "Will it hit?" ───────────────────────
//
// `client.vaultMarkets.predictions`. Yes/no contracts on Crossly prices that
// pay $1 if true and $0 if not, bought at 1-99 cents, player against player,
// fully paid at entry (no leverage, no margin). Every order names `venue`:
// 'paper' (practice, always open, PLAY MONEY ONLY) or 'live' (the real venue:
// Crossly itself once its DCM / DCO registrations are set, else a partner DCM;
// 503 with `error.details.missing` until one is). A probability is the
// market's own price, display only, never a Crossly mark. Money fields are
// integer CENTS of US dollars. Reads need `vault-markets:read`, anything that
// places, cancels or changes something `vault-markets:trade`.
//
// The live market stream (`GET /v1/vault-markets/predictions/markets/:id/stream`)
// is a text/event-stream that stays open, so it has no method here: read it
// with `fetch` or an EventSource. `market(id)` is its first event, on demand.

export type PredictionAction = 'buy_yes' | 'sell_yes' | 'buy_no' | 'sell_no';
export type PredictionSide = 'yes' | 'no';
export type PredictionVenue = 'self' | 'partner' | 'paper';
export type PredictionVenueChoice = 'paper' | 'live';
export type PredictionShape = 'close_above' | 'close_below' | 'range' | 'touch' | 'outperform' | 'bucket';
export type PredictionUnderlyingKind = 'index' | 'book_key' | 'category_pair';
export type PredictionMarketStatus = 'open' | 'halted' | 'closed' | 'settling' | 'settled' | 'void';
export type PredictionOrderStatus = 'pending' | 'open' | 'filled' | 'cancelled' | 'expired' | 'rejected';

export interface PredictionProbability {
  /** Basis points (6400 = 64%), or null with no price yet. Display only, quality C. */
  bps: number | null;
  basis: 'mid' | 'last' | 'none';
  quality: 'C';
  /** "Market thinks 64% likely". */
  label: string;
  /** From the practice book (no live price yet). */
  practice: boolean;
}

export interface PredictionMarket {
  id: string;
  ticker: string;
  title: string;
  shape: PredictionShape;
  underlyingKind: PredictionUnderlyingKind;
  bookKey: string | null;
  indexId: string | null;
  indexBId: string | null;
  underlyingName: string;
  underlyingNameB: string | null;
  strike: number | null;
  strikeLow: number | null;
  strikeHigh: number | null;
  /** 'cents' (a key's mark) or 'points' (an index level). */
  unit: 'cents' | 'points';
  strikeLabel: string | null;
  expiryDay: string;
  closesAt: string;
  status: PredictionMarketStatus;
  haltedReason: string | null;
  yesBidCents: number | null;
  yesAskCents: number | null;
  lastYesCents: number | null;
  volumeContracts: number;
  openInterest: number;
  seriesCode: string;
  probability: PredictionProbability;
}

export interface PredictionMarketList { data: PredictionMarket[] }

export interface PredictionVenueStatus {
  mode: PredictionVenue;
  live: boolean;
  venueName: string;
  bookRunBy: string;
  moneyAt: string;
  missing: { self: string[]; partner: string[] };
  termsVersion: string | null;
  practice: true;
}

export interface PredictionLadderLevel { priceCents: number; contracts: number; orders: number }
export interface PredictionLadder {
  bids: PredictionLadderLevel[];
  asks: PredictionLadderLevel[];
  bestYesBid: number | null;
  bestYesAsk: number | null;
  bestNoBid: number | null;
  /** A partner venue's book, mirrored. */
  mirror: boolean;
}

export interface PredictionSettlement {
  id: string;
  marketId: string;
  outcome: 'yes' | 'no' | 'void';
  value: number | null;
  reason: string;
  source: Record<string, unknown>;
  rulesHash: string;
  supersedes: string | null;
  computedBy: string;
  prevHash: string;
  hash: string;
  at: string;
  review: string | null;
  disputeUntil: string | null;
  disputeReason: string | null;
  decisionNote: string | null;
}

export interface PredictionPosition {
  id: string;
  marketId: string;
  ticker: string;
  title: string;
  expiryDay: string;
  marketStatus: string;
  venue: PredictionVenue;
  playMoney: boolean;
  side: PredictionSide | null;
  contracts: number;
  costCents: number;
  realizedCents: number;
  feesCents: number;
  valueCents: number | null;
  maxPayoutCents: number;
  status: 'open' | 'settled' | 'void';
  payoutCents: number | null;
  refundCents: number | null;
  settledAt: string | null;
  shareCardId: string | null;
}
export interface PredictionPositionList { data: PredictionPosition[] }

export interface PredictionFill { id: string; contracts: number; yesPriceCents: number; role: 'taker' | 'maker'; feeCents: number; kind: 'mint' | 'transfer' | 'burn'; at: string }

export interface PredictionOrder {
  id: string;
  marketId: string;
  venue: PredictionVenue;
  action: PredictionAction;
  side: PredictionSide;
  /** In the action's own terms (sell_yes 64 = sell Yes at 64c). */
  priceCents: number;
  /** The price it rests at in the book (a sell rests as a bid on the other side). */
  bookPriceCents: number;
  reduceOnly: boolean;
  type: 'limit' | 'market';
  tif: 'gtc' | 'gtd' | 'ioc';
  postOnly: boolean;
  quantity: number;
  filled: number;
  status: PredictionOrderStatus;
  expiresAt: string | null;
  clientOrderId: string | null;
  lockedCents: number;
  feeCents: number;
  costCents: number;
  cancelReason: string | null;
  source: string;
  createdAt: string;
  doneAt: string | null;
  playMoney: boolean;
  fills: PredictionFill[];
  title?: string;
}
export interface PredictionOrderList { data: PredictionOrder[] }

export interface PredictionMarketDetail {
  market: PredictionMarket;
  venue: PredictionVenueStatus;
  book: PredictionLadder | null;
  practiceBook: PredictionLadder;
  trades: Array<{ yesPriceCents: number; contracts: number; venue: PredictionVenue; takerSide: PredictionSide; at: string }>;
  settlements: PredictionSettlement[];
  rules: { seriesCode: string; text: string; hash: string; version: number } | null;
  mine: PredictionPosition[];
  riskLine: string;
  practiceLabel: string;
  derivedPriceNote: string;
}

export interface PredictionHome {
  venue: PredictionVenueStatus;
  busiest: PredictionMarket[];
  expiringSoon: PredictionMarket[];
  underlyings: Array<{ kind: PredictionUnderlyingKind; ref: string; name: string; markets: number }>;
  myOpenPositions: number;
  riskLine: string;
  practiceLabel: string;
}

export interface PredictionWillItHit {
  eligible: boolean;
  expiries: Array<{ expiryDay: string; markets: PredictionMarket[] }>;
  venue: PredictionVenueStatus;
  riskLine: string;
}

export interface PredictionBoard {
  asOf: string;
  rows: Array<{ id: string; ticker: string; title: string; expiryDay: string; probabilityBps: number | null; label: string; practice: boolean; volumeContracts: number; status: PredictionMarketStatus }>;
  note: string;
}

export interface PredictionQuote {
  marketId: string;
  venue: PredictionVenue;
  action: PredictionAction;
  bookSide: PredictionSide;
  limitCents: number;
  fillableNow: number;
  averagePriceCents: number | null;
  costCents: number;
  estimatedFeeCents: number;
  lockCents: number;
  maxPayoutCents: number;
  reduceOnly: boolean;
  playMoney: boolean;
  risk: string;
}

export interface PredictionRulebookVersion { id: string; scope: 'venue' | 'series'; seriesId: string | null; version: number; body: string; hash: string; prevHash: string | null; effectiveAt: string; createdAt: string }
export interface PredictionRulebook { current: PredictionRulebookVersion; versions: PredictionRulebookVersion[]; chainOk: boolean }

export interface PredictionDailyPrices {
  day: string;
  prices: Array<{ marketId: string; ticker: string; title: string; venue: PredictionVenue; yesSettleCents: number | null; basis: string; volumeContracts: number; openInterest: number }>;
}

export interface PredictionSelfLimits {
  dailyLossLimitCents: number | null;
  excludedUntil: string | null;
  pending: { dailyLossLimitCents: number | null; excludedUntil: string | null; effectiveAt: string } | null;
  hold: { until: string; reason: string | null } | null;
}

export interface PredictionAccountStatus {
  venue: PredictionVenueStatus;
  account: { venue: 'self' | 'partner'; status: string; opened: boolean; region: string | null; termsVersion: string | null; termsAcceptedAt: string | null } | null;
  termsVersion: string | null;
  termsAccepted: boolean;
  eligibility: { ok: boolean; reason: string | null; code: string } | null;
  limits: PredictionSelfLimits;
  practice: { open: true; label: string };
}

export interface PredictionAlert { id: string; marketId: string; title?: string; levelPercent: number; direction: 'above' | 'below'; firedAt: string | null }
export interface PredictionAlertList { data: PredictionAlert[] }

export interface PredictionPaperAccount {
  playMoney: true;
  label: string;
  startingCents: number;
  cashCents: number;
  lockedCents: number;
  buyingPowerCents: number;
  openCostCents: number;
  positions: PredictionPosition[];
  workingOrders: PredictionOrder[];
}

export interface PredictionMissions {
  missions: Array<{ key: 'pm_first_call' | 'pm_settled'; title: string; goal: string; how: string; learn: string; done: boolean }>;
  reward: { pin: string; quest: string; note: string };
  playMoney: true;
}

export interface PredictionCallCard {
  id: string;
  title: string;
  ticker: string;
  side: 'Yes' | 'No';
  outcome: string | null;
  expiryDay: string;
  practice: boolean;
  headline: string;
  handle: string | null;
  showAmounts: boolean;
  amounts: { contracts: number; paid: string; won: string } | null;
  revoked: boolean;
  createdAt: string;
  url: string;
}

export interface PredictionMaker { id: string; userId: string; seriesId: string | null; status: 'applied' | 'active' | 'suspended' | 'revoked'; rebateCentiCentsPerContract: number; note: string | null; createdAt: string; approvedAt: string | null }
export interface PredictionMakerList { data: PredictionMaker[] }

export interface PredictionMarketsQuery {
  bookKey?: string;
  /** An index slug. */
  index?: string;
  kind?: PredictionUnderlyingKind;
  status?: 'open' | 'closed' | 'settled' | 'all';
  /** YYYY-MM-DD. */
  expiry?: string;
  q?: string;
  limit?: number;
}

export interface PredictionOrderInput {
  marketId: string;
  action: PredictionAction;
  type?: 'limit' | 'market';
  /** Cents 1-99 in the action's own terms; required for a limit. */
  priceCents?: number;
  quantity: number;
  tif?: 'gtc' | 'gtd' | 'ioc';
  /** ISO time, for a GTD order. */
  expiresAt?: string;
  postOnly?: boolean;
  clientOrderId?: string;
  /** 'paper' (default, practice) or 'live' (real money). */
  venue?: PredictionVenueChoice;
}

export interface PredictionQuoteInput { marketId: string; action: PredictionAction; quantity: number; priceCents?: number; venue?: PredictionVenueChoice }

export interface PredictionMassQuoteInput {
  quotes: Array<{ marketId: string; yesBidCents: number | null; yesAskCents: number | null; size: number }>;
  venue?: PredictionVenueChoice;
}

export interface PredictionMassQuoteResult { quotes: Array<{ marketId: string; bid: unknown; ask: unknown; error: string | null }> }

/** Round 14 methods (netting, combos, proposals, discussion, forecasters, history, amend, batches) come from the base. */
export class VaultMarketsPredictionsResource extends VaultMarketsPredictionsQ1Base {

  /* ── Markets ── */

  /** The markets home: busiest and soonest-expiring markets with their odds, the live venue, my open count. */
  home() {
    return this.http.request<PredictionHome>({ method: 'GET', path: '/v1/vault-markets/predictions' });
  }

  /** Markets, filtered by key, index, kind, status, expiry or text. */
  markets(params?: PredictionMarketsQuery) {
    return this.http.request<PredictionMarketList>({ method: 'GET', path: '/v1/vault-markets/predictions/markets', query: params ? { ...params } : undefined });
  }

  /** One market: terms, ladders (live and practice), trades, settlements, rules and my positions. */
  market(marketId: string) {
    return this.http.request<PredictionMarketDetail>({ method: 'GET', path: `/v1/vault-markets/predictions/markets/${encodeURIComponent(marketId)}` });
  }

  /** The "Will it hit?" panel for a key (`bookKey`) or an index (`index` slug). */
  willItHit(params: { bookKey?: string; index?: string }) {
    return this.http.request<PredictionWillItHit>({ method: 'GET', path: '/v1/vault-markets/predictions/will-it-hit', query: { ...params } });
  }

  /** The busiest open markets and their odds (the Trading Floor board). */
  board(params?: { limit?: number }) {
    return this.http.request<PredictionBoard>({ method: 'GET', path: '/v1/vault-markets/predictions/board', query: params });
  }

  /** What an order would do now (nothing placed). */
  quote(input: PredictionQuoteInput) {
    return this.http.request<PredictionQuote>({ method: 'GET', path: '/v1/vault-markets/predictions/quote', query: { ...input } });
  }

  /** Which venue is live (self, partner or paper) and what each real mode still needs. */
  venue() {
    return this.http.request<PredictionVenueStatus>({ method: 'GET', path: '/v1/vault-markets/predictions/venue' });
  }

  /** The venue rule book, every version hashed and chained. */
  rulebook() {
    return this.http.request<PredictionRulebook>({ method: 'GET', path: '/v1/vault-markets/predictions/rulebook' });
  }

  /** The published daily settlement prices for a day (YYYY-MM-DD, default yesterday). */
  dailyPrices(day?: string) {
    return this.http.request<PredictionDailyPrices>({ method: 'GET', path: '/v1/vault-markets/predictions/daily-prices', query: day ? { day } : undefined });
  }

  /* ── Account, terms, limits ── */

  /** My account at the live venue, terms, eligibility and limits. */
  account() {
    return this.http.request<PredictionAccountStatus>({ method: 'GET', path: '/v1/vault-markets/predictions/account' });
  }

  /** Open my account at the live venue. */
  openAccount() {
    return this.http.request<CreateVaultMarketPredictionAccountResponse>({ method: 'POST', path: '/v1/vault-markets/predictions/account' });
  }

  /** Accept the current contract terms (needed for real money). */
  acceptTerms() {
    return this.http.request<CreateVaultMarketPredictionTermResponse>({ method: 'POST', path: '/v1/vault-markets/predictions/terms' });
  }

  /** My self-set limits. */
  limits() {
    return this.http.request<PredictionSelfLimits>({ method: 'GET', path: '/v1/vault-markets/predictions/limits' });
  }

  /** Set a daily loss limit or a self-exclusion. Tighter now, looser after 24 hours. */
  setLimits(input: { dailyLossLimitCents?: number | null; excludedUntil?: string | null; excludeDays?: number | null }) {
    return this.http.request<PredictionSelfLimits>({ method: 'PUT', path: '/v1/vault-markets/predictions/limits', body: input });
  }

  /* ── Orders and positions ── */

  positions(params?: { venue?: 'paper' | 'live' | 'all'; status?: 'open' | 'settled' | 'all'; limit?: number }) {
    return this.http.request<PredictionPositionList>({ method: 'GET', path: '/v1/vault-markets/predictions/positions', query: params });
  }

  orders(params?: { status?: 'open' | 'done' | 'all'; venue?: 'paper' | 'live' | 'all'; marketId?: string; limit?: number }) {
    return this.http.request<PredictionOrderList>({ method: 'GET', path: '/v1/vault-markets/predictions/orders', query: params });
  }

  /** Place an order (paper by default; `venue: 'live'` for real money). */
  placeOrder(input: PredictionOrderInput) {
    return this.http.request<PredictionOrder>({ method: 'POST', path: '/v1/vault-markets/predictions/orders', body: input });
  }

  cancelOrder(orderId: string) {
    return this.http.request<PredictionOrder>({ method: 'POST', path: `/v1/vault-markets/predictions/orders/${encodeURIComponent(orderId)}/cancel` });
  }

  /** Cancel everything working, or only on one market. */
  cancelAll(marketId?: string) {
    return this.http.request<CreateVaultMarketProOrderCancelAllResponse>({ method: 'POST', path: '/v1/vault-markets/predictions/orders/cancel-all', body: marketId ? { marketId } : {} });
  }

  /** Dispute a settlement inside its 24-hour window (holders only). */
  disputeSettlement(settlementId: string, reason: string) {
    return this.http.request<CreateVaultMarketPredictionSettlementDisputeResponse>({ method: 'POST', path: `/v1/vault-markets/predictions/settlements/${encodeURIComponent(settlementId)}/dispute`, body: { reason } });
  }

  /* ── Alerts ── */

  alerts() {
    return this.http.request<PredictionAlertList>({ method: 'GET', path: '/v1/vault-markets/predictions/alerts' });
  }

  setAlert(input: { marketId: string; levelPercent: number; direction: 'above' | 'below' }) {
    return this.http.request<PredictionAlert>({ method: 'POST', path: '/v1/vault-markets/predictions/alerts', body: input });
  }

  deleteAlert(alertId: string) {
    return this.http.request<{ ok: true }>({ method: 'DELETE', path: `/v1/vault-markets/predictions/alerts/${encodeURIComponent(alertId)}` });
  }

  /* ── Practice ── */

  /** My practice account (play money only). */
  paper() {
    return this.http.request<PredictionPaperAccount>({ method: 'GET', path: '/v1/vault-markets/predictions/paper' });
  }

  /** Back to $1,000 of play money (once a day). */
  resetPaper() {
    return this.http.request<{ playMoney: true; cashCents: number; label: string }>({ method: 'POST', path: '/v1/vault-markets/predictions/paper/reset' });
  }

  missions() {
    return this.http.request<PredictionMissions>({ method: 'GET', path: '/v1/vault-markets/predictions/missions' });
  }

  /* ── Share cards ── */

  createCard(input: { positionId: string; showAmounts?: boolean }) {
    return this.http.request<PredictionCallCard>({ method: 'POST', path: '/v1/vault-markets/predictions/cards', body: input });
  }

  revokeCard(cardId: string) {
    return this.http.request<{ ok: true }>({ method: 'DELETE', path: `/v1/vault-markets/predictions/cards/${encodeURIComponent(cardId)}` });
  }

  /* ── Makers ── */

  makers() {
    return this.http.request<PredictionMakerList>({ method: 'GET', path: '/v1/vault-markets/predictions/makers' });
  }

  applyAsMaker(input: { seriesId?: string | null; note?: string } = {}) {
    return this.http.request<PredictionMaker>({ method: 'POST', path: '/v1/vault-markets/predictions/makers', body: input });
  }

  /** Replace my resting maker quotes (post-only) on up to 50 markets. */
  massQuote(input: PredictionMassQuoteInput) {
    return this.http.request<PredictionMassQuoteResult>({ method: 'POST', path: '/v1/vault-markets/predictions/makers/quotes', body: input });
  }
}
