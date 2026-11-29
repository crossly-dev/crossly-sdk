import type { HttpClient, IdempotencyOpts } from './_shared.js';
import { VaultMarketsSharesPlusBase } from './vault-markets-shares-plus.js';
import type {
  GetVaultMarketSharePaperSeryBookResponse,
  GetVaultMarketShareSeryBookResponse,
  GetVaultMarketShareSeryBookResponseBids,
} from '../generated/api-types.js';

// ─── Vault Shares: fractional shares of one vaulted item ─────────────────────
//
// `client.vaultMarkets.shares`. Each vaulted, authenticated, insured item can
// become its own series of a Reg A+ Tier 2 series LLC: a fixed number of
// shares (about $5 each at the mark, 100 to 100,000), sold in an offering
// through a registered broker-dealer (partner mode) or with Crossly as the
// ATS / broker-dealer (self mode), then traded on a share book after a 90-day
// lockup. Money and shares sit at the venue in your own name. Without a venue,
// everything runs on paper (play money). A share price times the share count
// is an implied item value for display only: never a mark. Shares are never
// collateral, lent or shorted. Every money field is integer CENTS of US
// dollars; quantities are whole shares. Reads need `vault-markets:read`;
// investing, trading and voting need `vault-markets:shares`.

export type ShareSeriesStatus = 'proposed' | 'qualifying' | 'offering' | 'closing' | 'lockup' | 'trading' | 'exit_pending' | 'wound_up' | 'failed';
export type SharesVenueMode = 'self' | 'partner' | 'paper';
export type ShareSide = 'buy' | 'sell';
export type ShareOrderType = 'limit' | 'market';
export type ShareTif = 'gtc' | 'gtd' | 'ioc';

export interface SharesVenue {
  mode: SharesVenueMode;
  live: boolean;
  missing: string[];
  issuer: string | null;
  termsVersion: string | null;
  operator: string;
  moneyHeldBy: string;
}

export interface SharesRules {
  venue: SharesVenue;
  rules: Record<string, number>;
  rights: { collateral: false; lendable: false; shortable: false };
  note: string;
}

export interface ShareSeries {
  id: string;
  code: string;
  status: ShareSeriesStatus;
  statusText: string;
  venue: SharesVenueMode;
  practice: boolean;
  bookKey: string;
  vaultItemId: string | null;
  title: string | null;
  label: string | null;
  imageUrl: string | null;
  issuer: string | null;
  offeringRef: string | null;
  totalShares: number;
  priceCents: number;
  retainedShares: number;
  offeredShares: number;
  minRaiseShares: number;
  soldShares: number;
  reserveCents: number;
  markAtOfferingCents: number;
  markQuality: string | null;
  tier: string | null;
  valuationStatementId: string | null;
  valuationHash: string | null;
  offeringOpensAt: string | null;
  offeringDeadline: string | null;
  closedAt: string | null;
  lockupEndsAt: string | null;
  tradingSince: string | null;
  lastPriceCents: number | null;
  lastTradeAt: string | null;
  /** Last share price x every share. Display only, quality C, never a mark. */
  impliedItemValueCents: number | null;
  quality: 'C';
  usableForRisk: false;
  /** The words shown with the implied value. */
  impliedLabel: string;
  halted: boolean;
  storageAccruedCents: number;
  insuranceAccruedCents: number;
  exitKind: string | null;
  exitCents: number | null;
  woundUpAt: string | null;
  failedReason: string | null;
  mine: { shares: number; bps: number; pctText: string } | null;
  rights: { collateral: false; lendable: false; shortable: false };
  href: string;
}

export type ShareLevel = GetVaultMarketShareSeryBookResponseBids;
export type ShareDepth = GetVaultMarketShareSeryBookResponse;
export interface ShareTapeFill { id: string; shares: number; priceCents: number; makerSide: ShareSide; takerSide: ShareSide; at: string; settled: boolean }

export interface ShareOrder {
  id: string;
  seriesId: string;
  side: ShareSide;
  type: ShareOrderType;
  tif: ShareTif;
  postOnly: boolean;
  shares: number;
  filledShares: number;
  remainingShares?: number;
  limitCents: number;
  amountCents: number | null;
  avgFillCents?: number | null;
  status: 'open' | 'partially_filled' | 'filled' | 'cancelled' | 'expired' | 'rejected';
  rejectReason?: string | null;
  expiresAt: string | null;
  jointVaultId?: string | null;
  createdAt: string;
  paper?: true;
}

export interface ShareSubscription {
  id: string;
  seriesId: string;
  shares: number;
  priceCents: number;
  amountCents: number;
  status: 'pending' | 'escrowed' | 'allocated' | 'refunding' | 'refunded' | 'rejected' | 'cancelled';
  venue: SharesVenueMode;
  jointVaultId: string | null;
  note: string | null;
  createdAt: string;
  allocatedAt: string | null;
  refundedAt: string | null;
}

export interface ShareBuyout {
  id: string;
  seriesId: string;
  kind: 'offer' | 'reserve';
  offerCents: number;
  markCents: number | null;
  status: 'funding' | 'voting' | 'accepted' | 'rejected' | 'lapsed' | 'withdrawn' | 'settling' | 'settled' | 'failed';
  mine: boolean;
  totalShares: number;
  yesShares: number;
  noShares: number;
  opensAt: string | null;
  closesAt: string | null;
  fundBy: string | null;
  decidedAt: string | null;
  decision: string | null;
  createdAt: string;
  myVote?: { shares: number; choice: 'yes' | 'no' | null } | null;
}

export interface ShareSeriesDetail {
  series: ShareSeries;
  depth: ShareDepth;
  tape: ShareTapeFill[];
  holders: { holders: number; distribution: Array<{ rank: number; shares: number; bps: number; pctText: string; you: boolean }> };
  buyouts: ShareBuyout[];
  my: { orders: ShareOrder[]; subscriptions: Array<{ id: string; shares: number; amountCents: number; status: string; createdAt: string }> } | null;
  venue: SharesVenue;
  note: string;
}

export interface ShareDistribution { id: string; seriesId: string; kind: string; shares: number; cents: number; status: string; createdAt: string }

export interface MyShares {
  holdings: Array<{ series: ShareSeries; shares: number; costCents: number; priceCents: number; impliedValueCents: number; unrealizedCents: number; firstAcquiredAt: string | null; jointVaultId: string | null }>;
  totals: { costCents: number; impliedValueCents: number };
  subscriptions: ShareSubscription[];
  distributions: ShareDistribution[];
  venue: SharesVenue;
  note: string;
}

export interface ShareWorldTile { seriesId: string; code: string; title: string | null; imageUrl: string | null; shares: number; totalShares: number; bps: number; caption: string; href: string }

export interface ShareInvestorView {
  venue: SharesVenueMode;
  live: boolean;
  missing: string[];
  termsVersion: string | null;
  investor: {
    status: string; termsVersion: string | null; termsCurrent: boolean; accredited: boolean;
    annualIncomeCents: number | null; netWorthCents: number | null; attestedAt: string | null; regALimitCents: number | null;
  } | null;
}

export interface ShareProposalPreview {
  eligible: boolean;
  problems: string[];
  markCents: number | null;
  markQuality: string | null;
  tier: string | null;
  terms: Record<string, number> | null;
  termsProblem: string | null;
  venue: SharesVenueMode;
}

export interface SharePaperAccount {
  note: string;
  cashCents: number;
  holdingsValueCents: number;
  equityCents: number;
  startingCents: number;
  resetAt: string;
  holdings: Array<{ seriesId: string; code: string; shares: number; totalShares: number; costCents: number; referenceCents: number; valueCents: number; unrealizedCents: number; realizedCents: number }>;
  openOrders: ShareOrder[];
  fills: Array<{ id: string; seriesId: string; side: ShareSide; shares: number; priceCents: number; feeCents: number; liquidity: string; counterparty: string; at: string }>;
}

export type SharePaperBook = GetVaultMarketSharePaperSeryBookResponse;

export interface ShareInvestorBody {
  /** The investor terms version in force (from `investor()`). */
  acceptTerms: string;
  accredited?: boolean;
  annualIncomeCents?: number;
  netWorthCents?: number;
}

export interface ShareProposeBody {
  vaultItemId: string;
  /** 0 to 50% of the shares. */
  retainedShares?: number;
  /** At least half of every share; default every offered share. */
  minRaiseShares?: number;
  /** 7-60, default 30. */
  days?: number;
  /** At least the offering valuation x 1.10, default x 1.25. */
  reserveCents?: number;
  /** Your own id for this call: a retry with the same id never proposes twice. */
  requestId?: string;
}

export interface ShareOrderBody {
  side: ShareSide;
  type: ShareOrderType;
  tif?: ShareTif;
  /** Whole shares; or `amountCents` on a buy. */
  shares?: number;
  amountCents?: number;
  /** Integer cents a share (limit orders). */
  limitCents?: number;
  /** ISO time, good-till-date orders only. */
  expiresAt?: string;
  postOnly?: boolean;
  requestId?: string;
  jointVaultId?: string;
}

export interface ShareSeriesList { data: ShareSeries[] }

const id = (s: string) => encodeURIComponent(s);

/** Round 14 (drops, auto-invest, baskets, gifts, perks, history) lives in the base class. */
export class VaultMarketsSharesResource extends VaultMarketsSharesPlusBase {
  constructor(http: HttpClient) {
    super(http);
  }

  /** The venue mode in force and what it needs, the rules, the disclosure. */
  rules() {
    return this.http.request<SharesRules>({ method: 'GET', path: '/v1/vault-markets/shares' });
  }

  /** Series: open offerings first, then trading. */
  series(params: { status?: ShareSeriesStatus; bookKey?: string; limit?: number } = {}) {
    return this.http.request<ShareSeriesList>({ method: 'GET', path: '/v1/vault-markets/shares/series', query: params });
  }

  /** One series: offering, book, tape, holders %, buyouts, your orders and subscriptions. */
  get(seriesId: string) {
    return this.http.request<ShareSeriesDetail>({ method: 'GET', path: `/v1/vault-markets/shares/series/${id(seriesId)}` });
  }

  /** A share book's depth. */
  book(seriesId: string) {
    return this.http.request<ShareDepth>({ method: 'GET', path: `/v1/vault-markets/shares/series/${id(seriesId)}/book` });
  }

  /** The latest fills on a share book. */
  tape(seriesId: string) {
    return this.http.request<{ data: ShareTapeFill[] }>({ method: 'GET', path: `/v1/vault-markets/shares/series/${id(seriesId)}/tape` });
  }

  /** Your shares, subscriptions and payouts. */
  mine() {
    return this.http.request<MyShares>({ method: 'GET', path: '/v1/vault-markets/shares/me' });
  }

  /** The world vault home's tiles: "you own 3.2%". */
  world() {
    return this.http.request<{ data: ShareWorldTile[] }>({ method: 'GET', path: '/v1/vault-markets/shares/world' });
  }

  /** Your offering subscriptions. */
  subscriptions() {
    return this.http.request<{ data: ShareSubscription[] }>({ method: 'GET', path: '/v1/vault-markets/shares/subscriptions' });
  }

  /** Your investor account at the venue and your Reg A+ limit. */
  investor() {
    return this.http.request<ShareInvestorView>({ method: 'GET', path: '/v1/vault-markets/shares/investor' });
  }

  /** Open or update your investor account (accept the terms, attest for the Reg A+ limit). */
  openInvestor(body: ShareInvestorBody, opts: IdempotencyOpts = {}) {
    return this.http.request<ShareInvestorView>({ method: 'POST', path: '/v1/vault-markets/shares/investor', body, idempotencyKey: opts.idempotencyKey });
  }

  /** Fractionalize instead: can this unit become a series, and on what terms. */
  preview(params: { vaultItemId: string; retainedShares?: number; minRaiseShares?: number; days?: number }) {
    return this.http.request<ShareProposalPreview>({ method: 'GET', path: '/v1/vault-markets/shares/preview', query: params });
  }

  /** Propose a series for one of your units. */
  propose(body: ShareProposeBody, opts: IdempotencyOpts = {}) {
    return this.http.request<ShareSeries>({ method: 'POST', path: '/v1/vault-markets/shares/series', body, idempotencyKey: opts.idempotencyKey });
  }

  /** Withdraw your proposal before the offering opens. */
  withdrawProposal(seriesId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<ShareSeries>({ method: 'POST', path: `/v1/vault-markets/shares/series/${id(seriesId)}/withdraw-proposal`, idempotencyKey: opts.idempotencyKey });
  }

  /** Subscribe for whole shares in an open offering (escrowed in your name; refunded on a miss). */
  subscribe(seriesId: string, body: { shares: number; requestId?: string; jointVaultId?: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<ShareSubscription>({ method: 'POST', path: `/v1/vault-markets/shares/series/${id(seriesId)}/subscribe`, body, idempotencyKey: opts.idempotencyKey });
  }

  /** Cancel an escrowed subscription while the offering is open. */
  cancelSubscription(subscriptionId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<ShareSubscription>({ method: 'POST', path: `/v1/vault-markets/shares/subscriptions/${id(subscriptionId)}/cancel`, idempotencyKey: opts.idempotencyKey });
  }

  /** Your share-book orders. */
  orders(params: { seriesId?: string; open?: boolean; limit?: number } = {}) {
    return this.http.request<{ data: ShareOrder[] }>({ method: 'GET', path: '/v1/vault-markets/shares/orders', query: params });
  }

  /** Place an order on a series' share book. */
  placeOrder(seriesId: string, body: ShareOrderBody, opts: IdempotencyOpts = {}) {
    return this.http.request<ShareOrder>({ method: 'POST', path: `/v1/vault-markets/shares/series/${id(seriesId)}/orders`, body, idempotencyKey: opts.idempotencyKey });
  }

  /** Cancel one of your open orders. */
  cancelOrder(orderId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<ShareOrder>({ method: 'POST', path: `/v1/vault-markets/shares/orders/${id(orderId)}/cancel`, idempotencyKey: opts.idempotencyKey });
  }

  /** Bid for the whole item (at least the mark x 1.10); holders vote. */
  offerBuyout(seriesId: string, body: { offerCents: number; requestId?: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<ShareBuyout>({ method: 'POST', path: `/v1/vault-markets/shares/series/${id(seriesId)}/buyouts`, body, idempotencyKey: opts.idempotencyKey });
  }

  /** Vote yes or no on a buyout. */
  vote(buyoutId: string, choice: 'yes' | 'no', opts: IdempotencyOpts = {}) {
    return this.http.request<ShareBuyout>({ method: 'POST', path: `/v1/vault-markets/shares/buyouts/${id(buyoutId)}/vote`, body: { choice }, idempotencyKey: opts.idempotencyKey });
  }

  /** Fund a reserve-sale purchase your whole-unit bid opened. */
  fundBuyout(buyoutId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<ShareBuyout>({ method: 'POST', path: `/v1/vault-markets/shares/buyouts/${id(buyoutId)}/fund`, idempotencyKey: opts.idempotencyKey });
  }

  /** Withdraw your buyout bid before its vote opens. */
  withdrawBuyout(buyoutId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<ShareBuyout>({ method: 'POST', path: `/v1/vault-markets/shares/buyouts/${id(buyoutId)}/withdraw`, idempotencyKey: opts.idempotencyKey });
  }

  /** You hold every share: take the item back whole (optionally ship it home). */
  recombine(seriesId: string, body: { withdraw?: { speed: 'standard' | 'expedited' } } = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<{ seriesId: string; vaultItemId: string; status: 'wound_up'; withdrawal: { feeCents: number; earlyWithdrawCents: number } | null }>({
      method: 'POST', path: `/v1/vault-markets/shares/series/${id(seriesId)}/recombine`, body, idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Your practice account (play money only). */
  paperAccount() {
    return this.http.request<SharePaperAccount>({ method: 'GET', path: '/v1/vault-markets/shares/paper' });
  }

  /** A series' practice book and house quote. */
  paperBook(seriesId: string) {
    return this.http.request<SharePaperBook>({ method: 'GET', path: `/v1/vault-markets/shares/paper/series/${id(seriesId)}/book` });
  }

  /** Place a practice order. */
  paperOrder(seriesId: string, body: Omit<ShareOrderBody, 'requestId' | 'jointVaultId'>, opts: IdempotencyOpts = {}) {
    return this.http.request<ShareOrder>({ method: 'POST', path: `/v1/vault-markets/shares/paper/series/${id(seriesId)}/orders`, body, idempotencyKey: opts.idempotencyKey });
  }

  /** Cancel a practice order. */
  paperCancel(orderId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<ShareOrder>({ method: 'POST', path: `/v1/vault-markets/shares/paper/orders/${id(orderId)}/cancel`, idempotencyKey: opts.idempotencyKey });
  }

  /** Subscribe with play money to a practice offering. */
  paperSubscribe(seriesId: string, shares: number, opts: IdempotencyOpts = {}) {
    return this.http.request<SharePaperAccount>({ method: 'POST', path: `/v1/vault-markets/shares/paper/series/${id(seriesId)}/subscribe`, body: { shares }, idempotencyKey: opts.idempotencyKey });
  }

  /** Start the practice account over (once a day). */
  paperReset(opts: IdempotencyOpts = {}) {
    return this.http.request<SharePaperAccount>({ method: 'POST', path: '/v1/vault-markets/shares/paper/reset', idempotencyKey: opts.idempotencyKey });
  }
}
