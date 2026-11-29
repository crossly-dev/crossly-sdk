import type { HttpClient, IdempotencyOpts } from './_shared.js';

// ─── Vault Markets fractional options: calls and puts on Crossly prices ─────
//
// `client.vaultMarkets.options`. Cash-settled European calls and puts with a
// 1x multiplier: one contract is one unit of the underlying (an item at its
// mark, or one index point = $1). Underlyings are Crossly indexes, and tier A
// item keys with 90 days of reliable marks. QUANTITIES are integer
// MILLI-contracts on the way back (`qtyMilli`, 125 = 0.125 contracts); on the
// way in you send `quantity` in contracts with up to three decimals. PRICES
// are integer CENTS per contract; an order must carry at least $1 of premium.
// The ticket may be quoted in implied volatility (`quoteMode: 'iv'`); the book
// trades on price. The live venue is `self` (Crossly is the venue and the
// clearing house), `partner` (routed to the index DCM) or none (503 naming
// the missing env); practice is always on. Every implied vol is display only
// (quality C), never a mark. Reads need `vault-markets:read`, writes
// `vault-markets:options`.

export type VmOptionType = 'call' | 'put';
export type VmOptionSide = 'buy' | 'sell';
export type VmOptionTif = 'gtc' | 'gtd' | 'ioc';
export type VmOptionVenueMode = 'self' | 'partner' | 'paper';
export type VmOptionQuoteMode = 'price' | 'iv';

export interface VmOptionVenue {
  mode: VmOptionVenueMode;
  partnerMissing: string[];
  selfMissing: string[];
  feedMissing?: string[];
  termsVersion: string | null;
  practice: true;
}

export interface VmOptionSeries {
  id: string;
  underlyingKind: 'index' | 'key';
  underlying: string;
  code: string;
  name: string;
  status: 'active' | 'suspended' | 'delisted' | string;
  eligibility: Record<string, unknown>;
  eligibleAt: string | null;
  refVol: number | null;
}

export interface VmOptionsOverview {
  venue: VmOptionVenue;
  series: VmOptionSeries[];
  ruleBook: { version: string; effectiveAt: string; hash: string } | null;
  product: { style: string; multiplier: number; quantity: string; minimumPremiumCents: number; quoting: string };
}

export interface VmOptionContract {
  id: string;
  symbol: string;
  type: VmOptionType;
  strikeCents: number;
  expiryDay: string;
  expiresAt: string;
  cycle: 'weekly' | 'monthly';
  status: 'open' | 'frozen' | 'expired' | 'settled' | 'delisted';
  lastPriceCents: number | null;
  openInterestMilli: number;
  partnerSymbol: string | null;
  seriesId: string;
  underlyingKind: 'index' | 'key';
  underlying: string;
  underlyingName: string;
  code: string;
}

export interface VmOptionGreeks { delta: number; gamma: number; vegaPerPoint: number; thetaPerDay: number; rhoPerPoint?: number }

export interface VmOptionChainLeg extends VmOptionContract {
  bidCents: number | null;
  askCents: number | null;
  bidQtyMilli: number | null;
  askQtyMilli: number | null;
  theoCents: number | null;
  /** Implied vol of the mid (or last), display only. */
  iv: number | null;
  ivSource: 'mid' | 'last' | null;
  greeks: VmOptionGreeks | null;
  tradable: boolean;
}

export interface VmOptionChain {
  underlying: { kind: 'index' | 'key'; ref: string; name: string; code: string; spotCents: number | null; spotAsOf: string | null; spotQuality: string; spotSource: string };
  series: { id: string; status: string; refVol: number; eligibility: Record<string, unknown> };
  venue: VmOptionVenue;
  rate: number;
  expiries: Array<{ day: string; cycle: string; contracts: number }>;
  expiry: string | null;
  rows: Array<{ strikeCents: number; call: VmOptionChainLeg | null; put: VmOptionChainLeg | null }>;
  ivLabel: string;
}

export interface VmOptionDisplayIv {
  underlying: string;
  listed: boolean;
  expiry?: string;
  iv: number | null;
  refVol?: number;
  label: string;
  quality: 'C';
  derived: true;
}

export interface VmOptionLevel { priceCents: number; qtyMilli: number; orders: number }
export interface VmOptionPrint { id: string; priceCents: number; qtyMilli: number; takerSide: VmOptionSide | null; venue: 'self' | 'partner'; at: string }

export interface VmOptionBook {
  contractId: string;
  symbol: string;
  status: string;
  underlying: string;
  bids: VmOptionLevel[];
  asks: VmOptionLevel[];
  bestBidCents: number | null;
  bestAskCents: number | null;
  trades: VmOptionPrint[];
}

export interface VmOptionDailyPrice {
  day: string;
  priceCents: number;
  method: 'book_vwap' | 'mid' | 'theoretical' | string;
  iv: number | null;
  underlyingCents: number | null;
  openInterestMilli: number;
  volumeMilli: number;
  hash: string;
}

export interface VmOptionSettlement {
  contractId: string;
  /** Cents per unit of the underlying. */
  valueCents: number;
  source: 'index_twap' | 'key_mark' | 'last_reliable';
  sourceDay: string;
  flagged: boolean;
  note: string;
  payload: Record<string, unknown>;
  prevHash: string;
  hash: string;
  seq: number;
  at: string;
}

export interface VmOptionContractPage {
  contract: VmOptionContract;
  book: VmOptionBook;
  daily: VmOptionDailyPrice[];
  settlement: VmOptionSettlement | null;
}

export interface VmOptionQuoteBody {
  contractId: string;
  side: VmOptionSide;
  /** Contracts, up to three decimals. */
  quantity: number;
  quoteMode?: VmOptionQuoteMode;
  /** Cents per contract (quoteMode 'price'). */
  priceCents?: number;
  /** Annualised implied vol as a decimal, 0.62 = 62% (quoteMode 'iv'). */
  iv?: number;
  subaccountId?: string | null;
}

export interface VmOptionPayoff {
  points: Array<{ spot: number; pnlCents: number }>;
  breakevens: number[];
  maxGainCents: number | null;
  maxLossCents: number | null;
}

export interface VmOptionQuote {
  contract: VmOptionContract;
  spotCents: number | null;
  rate: number;
  years: number;
  refVol: number;
  ok: boolean;
  problem: string | null;
  message: string | null;
  side?: VmOptionSide;
  qtyMilli?: number;
  priceCents?: number | null;
  iv?: number | null;
  theoCents?: number;
  premiumCents?: number | null;
  feeCents?: number;
  greeks?: VmOptionGreeks;
  payoff?: VmOptionPayoff | null;
  venue?: VmOptionVenueMode;
  /** Signed in: the margin this ticket needs (authoritative on the Crossly venue, an estimate on the partner venue). */
  margin?: Record<string, unknown> | null;
  ivLabel?: string;
}

export interface VmOptionOrderBody extends VmOptionQuoteBody {
  tif?: VmOptionTif;
  postOnly?: boolean;
  /** Required for tif 'gtd'. */
  expiresAt?: string | null;
  /** Your own id: the same id never places twice. */
  clientOrderId?: string | null;
  /** Partner venue: the routing terms version you accept (the overview's `venue.termsVersion`). */
  termsVersion?: string | null;
}

export interface VmOptionOrder {
  id: string;
  contractId: string;
  venue: 'self' | 'partner';
  side: VmOptionSide;
  priceCents: number;
  qtyMilli: number;
  filledMilli: number;
  tif: VmOptionTif;
  postOnly: boolean;
  expiresAt: string | null;
  status: 'working' | 'partially_filled' | 'filled' | 'cancelled' | 'rejected' | 'routed';
  cancelReason: string | null;
  quoteMode: VmOptionQuoteMode;
  iv: number | null;
  source: string;
  forced: boolean;
  clientOrderId: string | null;
  partnerOrderRef: string | null;
  holderAccountId: string | null;
  createdAt: string;
  updatedAt: string;
  symbol?: string;
}

export interface VmOptionFillSide { userId: string; holderAccountId: string | null; orderId: string | null; positionId: string; feeCents: number; variationCents: number }

export interface VmOptionFill {
  fillId: string;
  contractId: string;
  venue: 'self' | 'partner';
  priceCents: number;
  qtyMilli: number;
  premiumCents: number;
  forcedSide: VmOptionSide | null;
  buyer: VmOptionFillSide;
  seller: VmOptionFillSide;
}

export interface VmOptionPlaced { order: VmOptionOrder; fills: VmOptionFill[]; duplicate: boolean; routedTo?: string }

export interface VmOptionPosition {
  id: string;
  venue: 'self' | 'partner';
  status: 'open' | 'closed' | 'liquidating' | 'settled';
  contract: VmOptionContract;
  /** Signed milli-contracts: long > 0, short < 0. */
  qtyMilli: number;
  avgPriceCents: number;
  markCents: number | null;
  unrealizedCents: number | null;
  realizedCents: number;
  settledCents: number | null;
  /** Crossly venue: the price the position is settled to by variation. */
  settledToCents: number | null;
  hedgeFlag: 'protective_put' | null;
  greeks: VmOptionGreeks | null;
  /** Auto-deleveraging queue lights, 5 = first in line, 0 = not in the queue. */
  adlLights: number;
  openedAt: string;
}

export interface VmOptionPositions { account: { label: string; kind: 'individual' | 'subaccount'; subaccountId: string | null }; positions: VmOptionPosition[] }

export interface VmOptionPositionsPayoff { underlying: string; spotCents: number | null; legs: number; payoff: VmOptionPayoff | null }

export interface VmOptionMarginView {
  venue: VmOptionVenueMode;
  label: string;
  margin: {
    venue: 'self' | 'partner';
    authoritative: 'crossly' | 'partner';
    requirementCents: number;
    initialCents: number;
    equityCents: number;
    cashCents: number | null;
    optionValueCents: number;
    holdingsValueCents: number;
    partnerRequirementCents: number | null;
    state: 'ok' | 'call' | 'liquidate' | 'unknown';
    excessCents: number;
    byUnderlying: Array<{ underlying: string; name: string; spotCents: number | null; requirementCents: number; worst: { priceShock: number; volShock: number; pnlCents: number } | null; floorCents: number; offsets: string[] }>;
    label: string;
  } | null;
  last: { state: string; equityCents: number; requirementCents: number; callDeadline: string | null; at: string } | null;
}

export interface VmOptionHedges {
  protectivePuts: Array<{ positionId: string; symbol: string; bookKey: string; qtyMilli: number; strikeCents: number; expiryDay: string }>;
  coveredCalls: Array<{ collateralId: string; vaultItemId: string; contractId: string; qtyMilli: number; status: string; auctionLotId: string | null }>;
}

export interface VmOptionCoveredCallBody {
  vaultItemId: string;
  contractId: string;
  /** Up to one contract per unit (default 1). */
  quantity?: number;
  quoteMode?: VmOptionQuoteMode;
  priceCents?: number;
  iv?: number;
  tif?: VmOptionTif;
  expiresAt?: string | null;
  termsVersion?: string | null;
}

export interface VmOptionPracticeAccount {
  practice: true;
  cashCents: number;
  startingCents: number;
  equityCents: number;
  pnlCents: number;
  resets: number;
  positions: Array<{ contractId: string; symbol: string | null; type: VmOptionType | null; strikeCents: number | null; expiryDay: string | null; underlying: string | null; qtyMilli: number; avgPriceCents: number; markCents: number | null; valueCents: number; realizedCents: number; settledCents: number | null }>;
}

export interface VmOptionPracticeOrder {
  id: string;
  contractId: string;
  side: VmOptionSide;
  priceCents: number;
  qtyMilli: number;
  filledMilli: number;
  tif: VmOptionTif;
  quoteMode: VmOptionQuoteMode;
  iv: number | null;
  status: 'working' | 'filled' | 'cancelled' | 'expired';
  cancelReason: string | null;
  createdAt: string;
}

export interface VmOptionPracticeFill { id: string; orderId: string; contractId: string; side: VmOptionSide; priceCents: number; qtyMilli: number; source: 'book' | 'model'; at: string }

export interface VmOptionSeriesList { data: VmOptionSeries[] }
export interface VmOptionDailyList { data: VmOptionDailyPrice[] }
export interface VmOptionOrderList { data: VmOptionOrder[] }
export interface VmOptionPracticeOrderList { data: VmOptionPracticeOrder[] }
export interface VmOptionPracticeFillList { data: VmOptionPracticeFill[] }

const id = (s: string) => encodeURIComponent(s);

export class VaultMarketsOptionsResource {
  constructor(private http: HttpClient) {}

  /** The venue mode (and the env each mode still needs), active series, the rule book in force. */
  overview() {
    return this.http.request<VmOptionsOverview>({ method: 'GET', path: '/v1/vault-markets/options' });
  }

  /** Every series with its eligibility snapshot (`status` active by default, or all). */
  series(params: { status?: 'active' | 'all' } = {}) {
    return this.http.request<VmOptionSeriesList>({ method: 'GET', path: '/v1/vault-markets/options/series', query: params });
  }

  /** The chain for an underlying (index slug or book key); `expiry` YYYY-MM-DD, default the nearest. */
  chain(underlying: string, params: { expiry?: string } = {}) {
    return this.http.request<VmOptionChain>({ method: 'GET', path: `/v1/vault-markets/options/chain/${id(underlying)}`, query: params });
  }

  /** The at-the-money implied vol of the nearest expiry, display only (never a mark). */
  iv(underlying: string) {
    return this.http.request<VmOptionDisplayIv>({ method: 'GET', path: `/v1/vault-markets/options/iv/${id(underlying)}` });
  }

  /** One contract: terms, book, daily prices and its settlement once settled. */
  contract(contractId: string) {
    return this.http.request<VmOptionContractPage>({ method: 'GET', path: `/v1/vault-markets/options/contracts/${id(contractId)}` });
  }

  /** The Crossly-venue book and tape for a contract. */
  book(contractId: string, params: { levels?: number } = {}) {
    return this.http.request<VmOptionBook>({ method: 'GET', path: `/v1/vault-markets/options/contracts/${id(contractId)}/book`, query: params });
  }

  /** Published daily settlement prices, newest first. */
  daily(contractId: string, params: { days?: number } = {}) {
    return this.http.request<VmOptionDailyList>({ method: 'GET', path: `/v1/vault-markets/options/contracts/${id(contractId)}/daily`, query: params });
  }

  /** A contract's settlement (null until it settles). */
  settlement(contractId: string) {
    return this.http.request<{ settlement: VmOptionSettlement | null }>({ method: 'GET', path: `/v1/vault-markets/options/contracts/${id(contractId)}/settlement` });
  }

  /** Price a ticket without placing it: IV <-> price, premium, fee, Greeks, payoff, margin. */
  quote(body: VmOptionQuoteBody) {
    return this.http.request<VmOptionQuote>({ method: 'POST', path: '/v1/vault-markets/options/quote', body });
  }

  /** Place an order (idempotent on `clientOrderId`). */
  placeOrder(body: VmOptionOrderBody, opts: IdempotencyOpts = {}) {
    return this.http.request<VmOptionPlaced>({ method: 'POST', path: '/v1/vault-markets/options/orders', body, idempotencyKey: opts.idempotencyKey });
  }

  /** Your orders: `status` working (default) / done / all. */
  orders(params: { status?: 'working' | 'done' | 'all'; limit?: number; subaccountId?: string } = {}) {
    return this.http.request<VmOptionOrderList>({ method: 'GET', path: '/v1/vault-markets/options/orders', query: params });
  }

  /** Cancel a working order. */
  cancelOrder(orderId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<VmOptionOrder>({ method: 'POST', path: `/v1/vault-markets/options/orders/${id(orderId)}/cancel`, idempotencyKey: opts.idempotencyKey });
  }

  /** Your positions with marks, P&L, Greeks, hedge flag and ADL lights. */
  positions(params: { status?: 'open' | 'all'; subaccountId?: string } = {}) {
    return this.http.request<VmOptionPositions>({ method: 'GET', path: '/v1/vault-markets/options/positions', query: params });
  }

  /** Your whole position on one underlying at expiry. */
  payoff(params: { underlying: string; subaccountId?: string }) {
    return this.http.request<VmOptionPositionsPayoff>({ method: 'GET', path: '/v1/vault-markets/options/payoff', query: params });
  }

  /** Your options margin (authoritative on the Crossly venue, an estimate on the partner venue). */
  margin(params: { subaccountId?: string } = {}) {
    return this.http.request<VmOptionMarginView>({ method: 'GET', path: '/v1/vault-markets/options/margin', query: params });
  }

  /** Protective puts and covered calls on your holdings. */
  hedges() {
    return this.http.request<VmOptionHedges>({ method: 'GET', path: '/v1/vault-markets/options/hedges' });
  }

  /** Write a covered call against a stored vault unit (the unit is locked until the call is closed or expires). */
  writeCoveredCall(body: VmOptionCoveredCallBody, opts: IdempotencyOpts = {}) {
    return this.http.request<VmOptionPlaced & { collateralId: string }>({ method: 'POST', path: '/v1/vault-markets/options/covered-calls', body, idempotencyKey: opts.idempotencyKey });
  }

  /** Free a covered call's unit once the call it covers is closed. */
  releaseCoveredUnit(collateralId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<{ collateralId: string; status: 'released' }>({ method: 'POST', path: `/v1/vault-markets/options/covered-calls/${id(collateralId)}/release`, idempotencyKey: opts.idempotencyKey });
  }

  /** The practice account (play money only). */
  practice() {
    return this.http.request<VmOptionPracticeAccount>({ method: 'GET', path: '/v1/vault-markets/options/practice' });
  }

  /** A practice order (same ticket as a real one). */
  placePracticeOrder(body: VmOptionOrderBody) {
    return this.http.request<{ order: VmOptionPracticeOrder; practice: true; quote: { bidCents: number; askCents: number; theoCents: number } }>({ method: 'POST', path: '/v1/vault-markets/options/practice/orders', body });
  }

  practiceOrders(params: { status?: 'working' | 'done' | 'all'; limit?: number } = {}) {
    return this.http.request<VmOptionPracticeOrderList>({ method: 'GET', path: '/v1/vault-markets/options/practice/orders', query: params });
  }

  cancelPracticeOrder(orderId: string) {
    return this.http.request<VmOptionPracticeOrder>({ method: 'POST', path: `/v1/vault-markets/options/practice/orders/${id(orderId)}/cancel` });
  }

  practiceFills(params: { limit?: number } = {}) {
    return this.http.request<VmOptionPracticeFillList>({ method: 'GET', path: '/v1/vault-markets/options/practice/fills', query: params });
  }

  /** Start the practice account again with $10,000. */
  resetPractice() {
    return this.http.request<VmOptionPracticeAccount>({ method: 'POST', path: '/v1/vault-markets/options/practice/reset' });
  }
}
