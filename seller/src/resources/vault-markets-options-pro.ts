import type { HttpClient, IdempotencyOpts } from './_shared.js';
import type {
  GetVaultMarketOptionComboBookResponse,
  ListVaultMarketOptionComboRfqItem,
  ListVaultMarketOptionComboRfqResponse,
} from '../generated/api-types.js';

// ─── Vault Markets fractional options, round 14: strategies and analytics ───
//
// `client.vaultMarkets.optionsPro`. A STRATEGY (vertical, calendar, diagonal,
// straddle, strangle, butterfly, iron condor, collar, or your own 2-4 legs)
// is ONE order with ONE signed net price per unit: `limitNetCents` > 0 is the
// most you pay (a debit), < 0 the least credit you take. Every leg fills at
// once or none does: the combo book first, then the legs' own books. It is
// margined on the COMBINED scenario loss of its legs (a spread is margined as
// a spread). Crossly venue only for real money (409 combos_self_venue_only on
// the partner venue); practice strategies always work. Quantities in units
// with three decimals on the way in, milli-units (`qtyMilli`) on the way out;
// money in integer cents. Every implied vol is derived and display only,
// never a mark. Reads need `vault-markets:read`, actions `vault-markets:options`.

export type VmStrategyKind =
  | 'vertical'
  | 'calendar'
  | 'diagonal'
  | 'straddle'
  | 'strangle'
  | 'butterfly'
  | 'iron_condor'
  | 'collar'
  | 'custom'
  | 'roll';

export interface VmComboLeg {
  contractId: string;
  side: 'buy' | 'sell';
  /** 1-10; at least one leg has ratio 1. */
  ratio?: number;
}

export interface VmComboOrderBody {
  strategy?: VmStrategyKind;
  legs: VmComboLeg[];
  /** Units, up to three decimals. */
  quantity: number;
  /** Signed net per unit: + the most you pay, - the least credit you take. */
  limitNetCents: number;
  tif?: 'gtc' | 'gtd' | 'ioc';
  expiresAt?: string | null;
  postOnly?: boolean;
  clientOrderId?: string | null;
  subaccountId?: string | null;
}

export interface VmCombo {
  id: string;
  venue: 'self' | 'partner' | 'paper';
  strategy: VmStrategyKind | string;
  comboKey: string;
  side: 'buy' | 'sell';
  /** The legs as you hold them. */
  legs: Array<{ contractId: string; side: 'buy' | 'sell'; ratio: number }>;
  /** Per unit in your terms: + you pay, - you receive. */
  netCents: number;
  canonicalPriceCents: number;
  qtyMilli: number;
  filledMilli: number;
  tif: 'gtc' | 'gtd' | 'ioc';
  expiresAt: string | null;
  status: 'working' | 'partially_filled' | 'filled' | 'cancelled' | 'rejected';
  cancelReason: string | null;
  createdAt: string;
}

export interface VmStrategyPreviewBody {
  underlying?: string | null;
  kind: VmStrategyKind;
  direction?: 'long' | 'short';
  type?: 'call' | 'put';
  /** Strikes in cents, ascending. */
  strikes?: number[];
  /** Expiry days (YYYY-MM-DD): one, or near then far. */
  expiries?: string[];
  legs?: VmComboLeg[];
  quantity?: number;
  netCents?: number | null;
  subaccountId?: string | null;
}

export interface VmStrategyPreview {
  kind: VmStrategyKind;
  underlying: { ref: string; kind: string; name: string; spotCents: number };
  quantity: number;
  legs: Array<{
    contract: Record<string, unknown> & { id: string; symbol: string };
    side: 'buy' | 'sell';
    ratio: number;
    bidCents: number | null;
    askCents: number | null;
    refCents: number;
    marketCents: number;
    iv: number | null;
  }>;
  marketNetCents: number;
  netCents: number;
  totalCents: number;
  /** null = unbounded. */
  maxProfitCents: number | null;
  maxLossCents: number | null;
  breakevens: number[];
  payoff: { points: Array<{ spot: number; pnlCents: number }>; atExpiry: string; exact: boolean };
  greeks: { delta: number; gamma: number; vegaPerPoint: number; thetaPerDay: number };
  margin: { strategyCents: number; legsAloneCents: number; savedCents: number; label: string; account: Record<string, unknown> | null };
  comboKey: string;
  canonicalSide: 'buy' | 'sell';
  comboBook: { bestBidCents: number | null; bestAskCents: number | null };
  venue: 'self' | 'partner' | 'paper';
  ivLabel: string;
}

export interface VmStrategyKindInfo {
  kind: VmStrategyKind;
  strikes: number;
  expiries: number;
  needsType: boolean;
  name: string;
  long: string;
  short: string;
  defaultDirection: 'long' | 'short';
}

export type VmComboBook = GetVaultMarketOptionComboBookResponse;

export interface VmComboRfqBody {
  strategy?: VmStrategyKind;
  legs: VmComboLeg[];
  quantity: number;
  limitNetCents?: number | null;
  ttlSec?: number | null;
}

export type VmComboRfq = ListVaultMarketOptionComboRfqItem;

export type VmOptionsAnalytics = Record<string, unknown> & {
  iv: { current: number | null; rank: number | null; percentile: number | null; historyDays: number };
  historicalVol: { source: string; windows: Array<{ days: number; vol: number | null }> };
  putCall: { volume30d: number | null; openInterest: number | null };
  expiries: Array<{ day: string; daysLeft: number; atmIv: number | null; expectedMove: Record<string, number | null> | null }>;
  surface: { moneyness: number[]; rows: Array<{ day: string; years: number; atmIv: number | null; ivs: Array<number | null> }> } | null;
  derived: true;
};

export type VmOptionsRisk = Record<string, unknown> & {
  total: { delta: number; gamma: number; vegaPerPoint: number; thetaPerDay: number; deltaCents: number; gammaPerPctCents: number };
  scenario: { priceShift: number; volShift: number; daysForward: number; pnlCents: number; betaWeightedPnlCents: number | null };
  betaWeighted: { index: { slug: string; name: string }; indexCents: number | null; deltaIndexUnits: number | null } | null;
};

export interface VmRollBody {
  fromContractId: string;
  toContractId: string;
  quantity?: number | null;
  /** Net per contract for the whole roll: + you pay, - you receive. */
  limitNetCents: number;
  tif?: 'gtc' | 'gtd' | 'ioc';
  expiresAt?: string | null;
  subaccountId?: string | null;
  practice?: boolean;
}

export interface VmAutoClose {
  enabled: boolean;
  minutesBefore: number;
  onlyItm: boolean;
  maxSlippageBps: number;
  saved?: boolean;
}

export interface VmOptionNotice {
  id: string;
  kind: 'expiry_warning' | 'auto_close' | 'exercised' | 'assigned' | 'abandoned' | 'rolled';
  text: string;
  positionId: string | null;
  contractId: string;
  symbol: string | null;
  qtyMilli: number;
  settleCents: number | null;
  cashCents: number | null;
  at: string;
}

const id = (s: string) => encodeURIComponent(s);

export class VaultMarketsOptionsProResource {
  constructor(private http: HttpClient) {}

  /** The strategies the picker builds, each with its strike / expiry counts and plain text. */
  strategies() {
    return this.http.request<{ data: VmStrategyKindInfo[] }>({ method: 'GET', path: '/v1/vault-markets/options/strategies' });
  }

  /** Preview a strategy: legs at their prices, net, payoff, max profit / loss, breakevens, Greeks, margin. Places nothing. */
  previewStrategy(body: VmStrategyPreviewBody) {
    return this.http.request<VmStrategyPreview>({ method: 'POST', path: '/v1/vault-markets/options/strategies/preview', body });
  }

  /** Place a strategy (one net price, every leg or none). Idempotent on `clientOrderId`. */
  placeCombo(body: VmComboOrderBody, opts: IdempotencyOpts = {}) {
    return this.http.request<{ combo: VmCombo; fills: unknown[]; duplicate: boolean }>({ method: 'POST', path: '/v1/vault-markets/options/combos', body, idempotencyKey: opts.idempotencyKey });
  }

  /** Your strategies: `status` working (default), done or all. */
  combos(params: { status?: 'working' | 'done' | 'all'; limit?: number; subaccountId?: string } = {}) {
    return this.http.request<{ data: VmCombo[] }>({ method: 'GET', path: '/v1/vault-markets/options/combos', query: params });
  }

  cancelCombo(comboId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<VmCombo>({ method: 'POST', path: `/v1/vault-markets/options/combos/${id(comboId)}/cancel`, idempotencyKey: opts.idempotencyKey });
  }

  /** One strategy's combo book by its canonical key. */
  comboBook(params: { key: string; levels?: number }) {
    return this.http.request<VmComboBook>({ method: 'GET', path: '/v1/vault-markets/options/combos/book', query: params });
  }

  /** Ask makers for a firm net price on a whole strategy (Crossly venue). */
  openComboRfq(body: VmComboRfqBody, opts: IdempotencyOpts = {}) {
    return this.http.request<VmComboRfq>({ method: 'POST', path: '/v1/vault-markets/options/combos/rfq', body, idempotencyKey: opts.idempotencyKey });
  }

  comboRfqs() {
    return this.http.request<ListVaultMarketOptionComboRfqResponse>({ method: 'GET', path: '/v1/vault-markets/options/combos/rfq' });
  }

  /** Open strategy requests you may answer. */
  comboRfqInbox() {
    return this.http.request<ListVaultMarketOptionComboRfqResponse>({ method: 'GET', path: '/v1/vault-markets/options/combos/rfq/inbox' });
  }

  comboRfq(rfqId: string) {
    return this.http.request<VmComboRfq>({ method: 'GET', path: `/v1/vault-markets/options/combos/rfq/${id(rfqId)}` });
  }

  /** Answer with a firm net price per unit in the canonical terms (+ debit for the canonical buyer). */
  respondComboRfq(rfqId: string, body: { priceCents: number }) {
    return this.http.request<VmComboRfq>({ method: 'POST', path: `/v1/vault-markets/options/combos/rfq/${id(rfqId)}/respond`, body });
  }

  acceptComboRfq(rfqId: string, body: { responseId: string }) {
    return this.http.request<VmComboRfq>({ method: 'POST', path: `/v1/vault-markets/options/combos/rfq/${id(rfqId)}/accept`, body });
  }

  cancelComboRfq(rfqId: string) {
    return this.http.request<VmComboRfq>({ method: 'POST', path: `/v1/vault-markets/options/combos/rfq/${id(rfqId)}/cancel` });
  }

  withdrawComboRfqResponse(responseId: string) {
    return this.http.request<{ id: string; status: 'withdrawn' }>({ method: 'POST', path: `/v1/vault-markets/options/combos/rfq/responses/${id(responseId)}/withdraw` });
  }

  /** Vol surface and smile, IV rank / percentile, OI and volume, put/call, expected move, historical vol. */
  analytics(underlying: string, params: { expiry?: string } = {}) {
    return this.http.request<VmOptionsAnalytics>({ method: 'GET', path: `/v1/vault-markets/options/analytics/${id(underlying)}`, query: params });
  }

  /** Portfolio Greeks, a scenario's P&L and the beta-weighted delta. */
  risk(params: { book?: 'live' | 'practice'; priceShift?: number; volShift?: number; daysForward?: number; betaIndex?: string; subaccountId?: string } = {}) {
    return this.http.request<VmOptionsRisk>({ method: 'GET', path: '/v1/vault-markets/options/risk', query: params });
  }

  /** Roll a position to another contract as one order. */
  roll(body: VmRollBody, opts: IdempotencyOpts = {}) {
    return this.http.request<{ combo: VmCombo; rolled: boolean }>({ method: 'POST', path: '/v1/vault-markets/options/roll', body, idempotencyKey: opts.idempotencyKey });
  }

  autoClose(params: { subaccountId?: string } = {}) {
    return this.http.request<VmAutoClose>({ method: 'GET', path: '/v1/vault-markets/options/auto-close', query: params });
  }

  setAutoClose(body: Partial<VmAutoClose> & { subaccountId?: string | null }) {
    return this.http.request<VmAutoClose>({ method: 'PUT', path: '/v1/vault-markets/options/auto-close', body });
  }

  /** Expiry warnings, auto-closes, exercises, assignments, expiries worthless and rolls. */
  notices(params: { limit?: number } = {}) {
    return this.http.request<{ data: VmOptionNotice[] }>({ method: 'GET', path: '/v1/vault-markets/options/notices', query: params });
  }

  /** A practice strategy (play money). */
  placePracticeCombo(body: VmComboOrderBody) {
    return this.http.request<{ combo: VmCombo; practice: true; makerNetCents: number }>({ method: 'POST', path: '/v1/vault-markets/options/practice/combos', body });
  }

  practiceCombos(params: { status?: 'working' | 'done' | 'all'; limit?: number } = {}) {
    return this.http.request<{ data: VmCombo[] }>({ method: 'GET', path: '/v1/vault-markets/options/practice/combos', query: params });
  }
}
