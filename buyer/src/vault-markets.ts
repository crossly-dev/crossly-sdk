/**
 * Vault Markets, read only: "what is my vault worth".
 *
 * Built for agent wallets — an assistant holding a shopper's buyer token that
 * is asked what their vault holds and what it would fetch. Every method here
 * is a GET. Nothing places an order, takes an Instant Exit, lends or sells;
 * that happens on Crossly, with the person present.
 *
 * ── TWO NUMBERS, NEVER ONE ───────────────────────────────────────────
 * `worth()` returns the value AT THE MARKS (marks come only from trades on the
 * book) and, separately, a SELL-NOW estimate from the bids resting on the book
 * now. They answer different questions and must not be blended or rounded
 * into each other when you report them. A mark's `quality` matters too: A and
 * B are reliable, C is indicative (few recent trades), `none` means no price —
 * say "indicative" when you quote a C-marked value.
 *
 * Scopes: your own holdings, history, watchlist and Instant Exit quotes need
 * `buyer:orders:read`; indexes are market data and need `buyer:catalog:read`.
 */
import type { BuyerHttpClient } from './client.js';
import { VaultSharesPlusReads } from './vault-shares-plus.js';

/** A mark's quality: A / B reliable, C indicative, `none` = no market price yet. */
export type VaultMarkQuality = 'A' | 'B' | 'C' | 'none';

/** How much of a value rests on reliable vs indicative marks, and units with no mark. */
export interface VaultMarkSplit {
  reliableCents: number;
  indicativeCents: number;
  unmarkedUnits: number;
}

export interface VaultTodayChange {
  since: string | null;
  previousCents: number | null;
  changeCents: number | null;
  changeBps: number | null;
}

export interface VaultSellNowEstimate {
  proceedsCents: number;
  units: number;
  unplacedUnits: number;
  keys: number;
  blocked: Array<{ bookKey: string; reason: string }>;
  note: string;
}

/** `vaultMarkets.worth()` — what the vault is worth now. */
export interface VaultWorth {
  asOf: string;
  valueCents: number;
  vaultCents: number;
  onLoanCents: number;
  positionsCents: number;
  units: number;
  unitsOnLoan: number;
  marks: VaultMarkSplit;
  costCents: number;
  pnlCents: number;
  today: VaultTodayChange;
  sellNow: VaultSellNowEstimate;
  /** Plain words on how far to trust the value; repeat it rather than paraphrasing it away. */
  note: string;
}

/** One unit in the vault at its mark. */
export interface VaultHolding {
  id: string;
  status: string;
  bookKey: string | null;
  skuName: string | null;
  variantLabel: string | null;
  imageUrl: string | null;
  markCents: number | null;
  markQuality: VaultMarkQuality;
  markConfidenceBps: number | null;
  costCents: number | null;
  pnlCents: number | null;
  /** Where it really stands: stored, listed, lent, pledged, at the grader, … */
  situation: string;
  tradable: boolean;
  [k: string]: unknown;
}

export interface VaultHoldingsList {
  data: VaultHolding[];
  meta?: {
    totals?: { valueCents: number; costCents: number; pnlCents: number; units: number; unitsOnLoan: number; marks: VaultMarkSplit };
    onLoan?: Array<Record<string, unknown>>;
    [k: string]: unknown;
  };
}

export interface VaultHistoryPoint {
  day: string;
  totalCents: number;
  vaultCents: number;
  onLoanCents: number;
  positionsCents: number;
  units: number;
}

export interface VaultHistory {
  series: VaultHistoryPoint[];
  now: Record<string, unknown> & { totalCents: number; at: string; marks: VaultMarkSplit };
  today: VaultTodayChange;
}

export interface VaultWatchRow {
  bookKey: string;
  name: string | null;
  label: string | null;
  imageUrl: string | null;
  markCents: number | null;
  markQuality?: VaultMarkQuality;
  change24hBps: number | null;
  change7dBps: number | null;
  sparkline: Array<{ day: string; cents: number }>;
  addedAt: string;
}

export interface VaultWatchList {
  data: VaultWatchRow[];
}

/** An Instant Exit quote: the best resting bid on a key. A quote, never an order. */
export interface VaultExitQuote {
  bookKey: string;
  markCents: number | null;
  bestBidCents: number | null;
  unitsAtBest: number;
  shareOfMarkBps: number | null;
  dealerBid: boolean;
  committedDealers: number;
  levels: Array<{ priceCents: number; units: number; dealer: boolean }>;
  floorBps: number;
  available: boolean;
  reason: string | null;
  [k: string]: unknown;
}

export interface VaultHoldingExitQuote extends VaultExitQuote {
  unitsHeld: number;
  sellableUnitIds: string[];
}

export interface VaultExitQuoteList {
  data: VaultHoldingExitQuote[];
}

export interface VaultUnitExitQuote extends VaultExitQuote {
  vaultItemId: string;
}

export interface VaultIndexSummary {
  slug: string;
  name: string;
  kind: string;
  value: number | null;
  changeBps: number | null;
  /** Why there is no number (below the data gate, halted, retired); null when the level is published. */
  notice: string | null;
  [k: string]: unknown;
}

export interface VaultIndexList {
  data: VaultIndexSummary[];
}

export interface VaultIndexDetail extends VaultIndexSummary {
  history: Array<{ day: string; value: number; constituents: number; status: string }>;
  now: { day: string; value: number | null };
}

export type VaultIndexKind = 'category' | 'brand' | 'curated' | 'custom' | 'composite' | 'segment';

/**
 * Vault Shares: fractional shares of one vaulted item, offered under Reg A+
 * through a registered venue. The share price times the share count is an
 * implied item value for display only, never a mark.
 */
export type VaultShareSeriesStatus = 'proposed' | 'qualifying' | 'offering' | 'closing' | 'lockup' | 'trading' | 'exit_pending' | 'wound_up' | 'failed';

export interface VaultShareSeries {
  id: string;
  code: string;
  status: VaultShareSeriesStatus;
  statusText: string;
  venue: 'self' | 'partner' | 'paper';
  practice: boolean;
  bookKey: string;
  title: string | null;
  imageUrl: string | null;
  totalShares: number;
  priceCents: number;
  offeredShares: number;
  soldShares: number;
  offeringDeadline: string | null;
  lockupEndsAt: string | null;
  lastPriceCents: number | null;
  /** Display only, quality C, never a mark. */
  impliedItemValueCents: number | null;
  mine: { shares: number; bps: number; pctText: string } | null;
  href: string;
  [key: string]: unknown;
}

export interface VaultShareSeriesList { data: VaultShareSeries[] }

export interface VaultShareSeriesDetail {
  series: VaultShareSeries;
  depth: { bids: Array<{ priceCents: number; shares: number; orders: number }>; asks: Array<{ priceCents: number; shares: number; orders: number }>; bestBidCents: number | null; bestAskCents: number | null };
  tape: Array<{ id: string; shares: number; priceCents: number; makerSide: 'buy' | 'sell'; takerSide: 'buy' | 'sell'; at: string; settled: boolean }>;
  holders: { holders: number; distribution: Array<{ rank: number; shares: number; bps: number; pctText: string; you: boolean }> };
  buyouts: Array<Record<string, unknown>>;
  note: string;
  [key: string]: unknown;
}

export interface VaultSharesMine {
  holdings: Array<{ series: VaultShareSeries; shares: number; costCents: number; priceCents: number; impliedValueCents: number; unrealizedCents: number }>;
  totals: { costCents: number; impliedValueCents: number };
  subscriptions: Array<Record<string, unknown>>;
  distributions: Array<Record<string, unknown>>;
  note: string;
}

/* ── Prediction markets ("Will it hit?"), read only ─────────────────── */

/** A yes/no market on a Crossly price: pays $1 if true, $0 if not. The probability is the market's own price, display only. */
export interface PredictionMarket {
  id: string;
  ticker: string;
  title: string;
  shape: 'close_above' | 'close_below' | 'range' | 'touch' | 'outperform' | 'bucket';
  underlyingKind: 'index' | 'book_key' | 'category_pair';
  bookKey: string | null;
  underlyingName: string;
  strike: number | null;
  strikeLow: number | null;
  strikeHigh: number | null;
  unit: 'cents' | 'points';
  strikeLabel: string | null;
  expiryDay: string;
  closesAt: string;
  status: 'open' | 'halted' | 'closed' | 'settling' | 'settled' | 'void';
  yesBidCents: number | null;
  yesAskCents: number | null;
  lastYesCents: number | null;
  volumeContracts: number;
  openInterest: number;
  probability: { bps: number | null; basis: 'mid' | 'last' | 'none'; quality: 'C'; label: string; practice: boolean };
}

export interface PredictionMarketList { data: PredictionMarket[] }

export interface PredictionMarketDetail {
  market: PredictionMarket;
  book: { bids: Array<{ priceCents: number; contracts: number }>; asks: Array<{ priceCents: number; contracts: number }>; bestYesBid: number | null; bestYesAsk: number | null } | null;
  practiceBook: { bids: Array<{ priceCents: number; contracts: number }>; asks: Array<{ priceCents: number; contracts: number }>; bestYesBid: number | null; bestYesAsk: number | null };
  trades: Array<{ yesPriceCents: number; contracts: number; venue: string; takerSide: 'yes' | 'no'; at: string }>;
  settlements: Array<{ id: string; outcome: 'yes' | 'no' | 'void'; value: number | null; hash: string; rulesHash: string; at: string; review: string | null }>;
  rules: { seriesCode: string; text: string; hash: string; version: number } | null;
  riskLine: string;
}

export interface PredictionPosition {
  id: string;
  marketId: string;
  ticker: string;
  title: string;
  expiryDay: string;
  venue: 'self' | 'partner' | 'paper';
  playMoney: boolean;
  side: 'yes' | 'no' | null;
  contracts: number;
  costCents: number;
  valueCents: number | null;
  status: 'open' | 'settled' | 'void';
  payoutCents: number | null;
  refundCents: number | null;
}

export interface PredictionPositionList { data: PredictionPosition[] }

export interface PredictionBoard {
  asOf: string;
  rows: Array<{ id: string; ticker: string; title: string; expiryDay: string; probabilityBps: number | null; label: string; practice: boolean; volumeContracts: number }>;
  note: string;
}

/** A market's probability over time (display only, never a mark), candles, volume and open interest. */
export interface PredictionHistory {
  marketId: string;
  venue: 'self' | 'partner' | 'paper';
  playMoney: boolean;
  range: '1d' | '1w' | '1m' | 'all';
  bucketMinutes: number;
  points: Array<{ t: string; probabilityBps: number | null; yesBidCents: number | null; yesAskCents: number | null; volumeContracts: number; openInterest: number }>;
  candles: Array<{ t: string; open: number; high: number; low: number; close: number; volume: number }>;
  now: { probabilityBps: number | null; yesBidCents: number | null; yesAskCents: number | null; lastYesCents: number | null; volumeContracts: number; openInterest: number; volume24hContracts: number };
  note: string;
}

/** One expiry's markets, your holdings in each and their real worst / best case together. */
export interface PredictionEvent {
  eventId: string;
  expiryDay: string;
  venue: 'self' | 'partner' | 'paper';
  playMoney: boolean;
  bucketSet: boolean;
  markets: Array<{ id: string; ticker: string; title: string; strike: number | null; strikeLow: number | null; strikeHigh: number | null; status: string; yes: number; no: number; costCents: number }>;
  risk: { costCents: number; guaranteedCents: number; bestCents: number; worstLossCents: number; bestGainCents: number; grossAtRiskCents: number; nettedCents: number };
  mergeableSets: number;
  note: string;
}

export interface PredictionLeaderboard {
  period: 'week' | 'month' | 'all';
  metric: 'pnl' | 'accuracy' | 'brier';
  venue: 'live' | 'paper';
  playMoney: boolean;
  rows: Array<{ rank: number; forecasterId: string; displayName: string; pnlCents: number; settled: number; accuracyBps: number | null; forecasts: number; brier: number | null }>;
  note: string;
}

export interface PredictionComment {
  id: string;
  marketId: string | null;
  seriesId: string | null;
  parentId: string | null;
  body: string;
  status: 'visible' | 'hidden' | 'removed';
  author: { name: string | null; forecasterId: string | null; holds: 'yes' | 'no' | null };
  createdAt: string;
  replies?: PredictionComment[];
}

export interface PredictionCommentList { data: PredictionComment[] }

/** Vault Markets reads for the authenticated buyer. */
/** Round 14 Vault Shares reads (drops, baskets, history, perks, auto-invest, gifts) live in the base class. */
export class VaultMarketsResource extends VaultSharesPlusReads {
  constructor(http: BuyerHttpClient) {
    super(http);
  }

  /**
   * What the vault is worth now: value at the marks with its quality split,
   * cost and P&L, today's change, and a separate sell-now estimate from the
   * bids resting on the book. Requires `buyer:orders:read`.
   */
  worth() {
    return this.http.request<VaultWorth>({ method: 'GET', path: '/v1/buyer/vault-markets/worth' });
  }

  /** Each unit held, at its mark and the mark's quality; `meta.totals` sums them. Requires `buyer:orders:read`. */
  holdings() {
    return this.http.request<VaultHoldingsList>({ method: 'GET', path: '/v1/buyer/vault-markets/holdings' });
  }

  /** Value by day at the marks (oldest first, today live). `days` 1-1825, default 90. Requires `buyer:orders:read`. */
  history(params: { days?: number } = {}) {
    return this.http.request<VaultHistory>({ method: 'GET', path: '/v1/buyer/vault-markets/history', query: params });
  }

  /** Watched book keys with mark, quality, 24 h / 7 d change and a 30-day sparkline. Requires `buyer:orders:read`. */
  watchlist() {
    return this.http.request<VaultWatchList>({ method: 'GET', path: '/v1/buyer/vault-markets/watchlist' });
  }

  /** Instant Exit quotes for everything held, one per book key. Quotes only. Requires `buyer:orders:read`. */
  exitQuotes() {
    return this.http.request<VaultExitQuoteList>({ method: 'GET', path: '/v1/buyer/vault-markets/instant-exit' });
  }

  /** The Instant Exit quote for one vault unit you hold. Requires `buyer:orders:read`. */
  exitQuote(vaultItemId: string) {
    return this.http.request<VaultUnitExitQuote>({ method: 'GET', path: `/v1/buyer/vault-markets/instant-exit/${encodeURIComponent(vaultItemId)}` });
  }

  /** Crossly indexes over vault book keys with level now and change. Requires `buyer:catalog:read`. */
  indexes(params: { kind?: VaultIndexKind } = {}) {
    return this.http.request<VaultIndexList>({ method: 'GET', path: '/v1/buyer/vault-markets/indexes', query: params });
  }

  /** One index with its published daily closes. `days` 1-1825, default 365. Requires `buyer:catalog:read`. */
  index(slug: string, params: { days?: number } = {}) {
    return this.http.request<VaultIndexDetail>({ method: 'GET', path: `/v1/buyer/vault-markets/indexes/${encodeURIComponent(slug)}`, query: params });
  }

  /** Your Vault Shares: shares and percent of each item, cost, implied value (display only), subscriptions and payouts. Requires `buyer:orders:read`. */
  shares() {
    return this.http.request<VaultSharesMine>({ method: 'GET', path: '/v1/buyer/vault-markets/shares' });
  }

  /** Vault Shares series, open offerings first. Requires `buyer:catalog:read`. */
  shareSeries(params: { status?: VaultShareSeriesStatus; bookKey?: string; limit?: number } = {}) {
    return this.http.request<VaultShareSeriesList>({ method: 'GET', path: '/v1/buyer/vault-markets/shares/series', query: params });
  }

  /** One Vault Shares series: offering, share book, fills, holders as percentages, buyouts. Requires `buyer:catalog:read`. */
  shareSeriesDetail(seriesId: string) {
    return this.http.request<VaultShareSeriesDetail>({ method: 'GET', path: `/v1/buyer/vault-markets/shares/series/${encodeURIComponent(seriesId)}` });
  }

  /** Fractional options series on Crossly prices (indexes, and tier A item keys): underlying, status, eligibility. Requires `buyer:catalog:read`. */
  optionSeries(params: { status?: 'active' | 'all' } = {}) {
    return this.http.request<{ data: BuyerOptionSeries[] }>({ method: 'GET', path: '/v1/buyer/vault-markets/options/series', query: params });
  }

  /** The option chain for an underlying (index slug or book key); `expiry` YYYY-MM-DD, default the nearest. Prices are cents per contract. Requires `buyer:catalog:read`. */
  optionChain(underlying: string, params: { expiry?: string } = {}) {
    return this.http.request<BuyerOptionChain>({ method: 'GET', path: `/v1/buyer/vault-markets/options/chain/${encodeURIComponent(underlying)}`, query: params });
  }

  /** The at-the-money implied vol on an underlying, display only (never a mark). Requires `buyer:catalog:read`. */
  optionImpliedVol(underlying: string) {
    return this.http.request<BuyerOptionImpliedVol>({ method: 'GET', path: `/v1/buyer/vault-markets/options/iv/${encodeURIComponent(underlying)}` });
  }

  /** Your options positions (quantities in milli-contracts, money in cents). Requires `buyer:orders:read`. */
  optionPositions(params: { status?: 'open' | 'all' } = {}) {
    return this.http.request<BuyerOptionPositions>({ method: 'GET', path: '/v1/buyer/vault-markets/options/positions', query: params });
  }

  /** Round 14: the options strategies the picker builds and what each does. Requires `buyer:catalog:read`. */
  optionStrategies() {
    return this.http.request<{ data: BuyerOptionStrategyKind[] }>({ method: 'GET', path: '/v1/buyer/vault-markets/options/strategies' });
  }

  /** Round 14: options analytics on an underlying (vol surface and smile, IV rank, OI / volume, put/call, expected move, historical vol). Derived, display only. Requires `buyer:catalog:read`. */
  optionAnalytics(underlying: string, params: { expiry?: string } = {}) {
    return this.http.request<BuyerOptionAnalytics>({ method: 'GET', path: `/v1/buyer/vault-markets/options/analytics/${encodeURIComponent(underlying)}`, query: params });
  }

  /** Round 14: your options portfolio Greeks, a scenario's P&L and the beta-weighted delta. Requires `buyer:orders:read`. */
  optionRisk(params: { book?: 'live' | 'practice'; priceShift?: number; volShift?: number; daysForward?: number; betaIndex?: string } = {}) {
    return this.http.request<BuyerOptionRisk>({ method: 'GET', path: '/v1/buyer/vault-markets/options/risk', query: params });
  }

  /** Round 14: your options strategies (working by default). Requires `buyer:orders:read`. */
  optionStrategyOrders(params: { status?: 'working' | 'done' | 'all'; limit?: number } = {}) {
    return this.http.request<{ data: BuyerOptionStrategyOrder[] }>({ method: 'GET', path: '/v1/buyer/vault-markets/options/combos', query: params });
  }

  /** Round 14: your options notices (expiry warnings, auto-closes, exercises, assignments, expiries worthless, rolls). Requires `buyer:orders:read`. */
  optionNotices(params: { limit?: number } = {}) {
    return this.http.request<{ data: BuyerOptionNotice[] }>({ method: 'GET', path: '/v1/buyer/vault-markets/options/notices', query: params });
  }

  /** "Will it hit?" prediction markets (filter by key, index slug, kind, status, expiry, text). Read only. Requires `buyer:catalog:read`. */
  predictionMarkets(params: { bookKey?: string; index?: string; kind?: 'index' | 'book_key' | 'category_pair'; status?: 'open' | 'closed' | 'settled' | 'all'; expiry?: string; q?: string; limit?: number } = {}) {
    return this.http.request<PredictionMarketList>({ method: 'GET', path: '/v1/buyer/vault-markets/predictions/markets', query: params });
  }

  /** One prediction market: terms, ladders, trades, settlements and rules. Requires `buyer:catalog:read`. */
  predictionMarket(marketId: string) {
    return this.http.request<PredictionMarketDetail>({ method: 'GET', path: `/v1/buyer/vault-markets/predictions/markets/${encodeURIComponent(marketId)}` });
  }

  /** Your prediction positions (practice and live). Requires `buyer:orders:read`. */
  predictionPositions(params: { venue?: 'paper' | 'live' | 'all'; status?: 'open' | 'settled' | 'all'; limit?: number } = {}) {
    return this.http.request<PredictionPositionList>({ method: 'GET', path: '/v1/buyer/vault-markets/predictions/positions', query: params });
  }

  /** The busiest open prediction markets and their odds. Requires `buyer:catalog:read`. */
  predictionBoard(params: { limit?: number } = {}) {
    return this.http.request<PredictionBoard>({ method: 'GET', path: '/v1/buyer/vault-markets/predictions/board', query: params });
  }

  /** A prediction market's probability over time, candles, volume and open interest. Requires `buyer:catalog:read`. */
  predictionHistory(marketId: string, params: { range?: '1d' | '1w' | '1m' | 'all'; venue?: 'live' | 'paper'; maxPoints?: number } = {}) {
    return this.http.request<PredictionHistory>({ method: 'GET', path: `/v1/buyer/vault-markets/predictions/markets/${encodeURIComponent(marketId)}/history`, query: params });
  }

  /** One expiry's markets with your holdings and their real worst / best case. Requires `buyer:orders:read`. */
  predictionEvent(eventId: string, params: { venue?: 'paper' | 'live' } = {}) {
    return this.http.request<PredictionEvent>({ method: 'GET', path: `/v1/buyer/vault-markets/predictions/events/${encodeURIComponent(eventId)}`, query: params });
  }

  /** Opt-in forecaster leaderboards. Requires `buyer:catalog:read`. */
  predictionLeaderboard(params: { period?: 'week' | 'month' | 'all'; metric?: 'pnl' | 'accuracy' | 'brier'; venue?: 'live' | 'paper'; limit?: number } = {}) {
    return this.http.request<PredictionLeaderboard>({ method: 'GET', path: '/v1/buyer/vault-markets/predictions/leaderboard', query: params });
  }

  /** A market's (or series') discussion thread. Read only. Requires `buyer:catalog:read`. */
  predictionComments(params: { marketId?: string; seriesId?: string; limit?: number }) {
    return this.http.request<PredictionCommentList>({ method: 'GET', path: '/v1/buyer/vault-markets/predictions/comments', query: params });
  }
}

// ─── Fractional options reads (round 13) ──────────────────────────────
// Cash-settled European calls and puts, 1x multiplier; quantities are integer
// milli-contracts, prices integer cents per contract. Implied vols are
// display only (quality C).

export interface BuyerOptionSeries {
  id: string;
  underlyingKind: 'index' | 'key';
  underlying: string;
  code: string;
  name: string;
  status: string;
  eligibility: Record<string, unknown>;
  eligibleAt: string | null;
  refVol: number | null;
}

export interface BuyerOptionLeg {
  id: string;
  symbol: string;
  type: 'call' | 'put';
  strikeCents: number;
  expiryDay: string;
  status: string;
  bidCents: number | null;
  askCents: number | null;
  lastPriceCents: number | null;
  openInterestMilli: number;
  theoCents: number | null;
  iv: number | null;
  greeks: { delta: number; gamma: number; vegaPerPoint: number; thetaPerDay: number } | null;
}

export interface BuyerOptionChain {
  underlying: { kind: 'index' | 'key'; ref: string; name: string; spotCents: number | null };
  expiries: Array<{ day: string; cycle: string; contracts: number }>;
  expiry: string | null;
  rows: Array<{ strikeCents: number; call: BuyerOptionLeg | null; put: BuyerOptionLeg | null }>;
  ivLabel: string;
}

export interface BuyerOptionImpliedVol { underlying: string; listed: boolean; expiry?: string; iv: number | null; label: string; quality: 'C'; derived: true }

export interface BuyerOptionPositions {
  account: { label: string; kind: 'individual' | 'subaccount'; subaccountId: string | null };
  positions: Array<{ id: string; venue: 'self' | 'partner'; status: string; qtyMilli: number; avgPriceCents: number; markCents: number | null; unrealizedCents: number | null; realizedCents: number; settledCents: number | null; contract: { symbol: string; type: 'call' | 'put'; strikeCents: number; expiryDay: string; underlying: string } }>;
}

// ─── Fractional options reads (round 14) ──────────────────────────────

export interface BuyerOptionStrategyKind { kind: string; strikes: number; expiries: number; needsType: boolean; name: string; long: string; short: string; defaultDirection: 'long' | 'short' }

export type BuyerOptionAnalytics = Record<string, unknown> & {
  iv: { current: number | null; rank: number | null; percentile: number | null; historyDays: number };
  historicalVol: { source: string; windows: Array<{ days: number; vol: number | null }> };
  putCall: { volume30d: number | null; openInterest: number | null };
  derived: true;
};

export type BuyerOptionRisk = Record<string, unknown> & {
  total: { delta: number; gamma: number; vegaPerPoint: number; thetaPerDay: number; deltaCents: number };
  scenario: { priceShift: number; volShift: number; daysForward: number; pnlCents: number };
};

export interface BuyerOptionStrategyOrder {
  id: string;
  strategy: string;
  side: 'buy' | 'sell';
  legs: Array<{ contractId: string; side: 'buy' | 'sell'; ratio: number }>;
  /** Per unit, your terms: + you pay, - you receive. */
  netCents: number;
  qtyMilli: number;
  filledMilli: number;
  status: string;
  createdAt: string;
}

export interface BuyerOptionNotice { id: string; kind: string; text: string; symbol: string | null; qtyMilli: number; settleCents: number | null; cashCents: number | null; at: string }
