import type { HttpClient, IdempotencyOpts, JsonObject } from './_shared.js';

/**
 * Price history, your price watchlist, its alert rules and the "same item?" matches (docs/PRICE-HISTORY.md).
 * All of it is YOUR account's data. Every price is an integer in CENTS. The shapes mirror
 * `@crosslister/shared/constants/price-history*` (the SDK has zero deps, so they are restated here).
 */
export type PriceKind = 'retail' | 'resale_active' | 'resale_sold';
export type PriceHistoryDays = 7 | 30 | 90 | 180 | 365 | 730 | 1095;
export type PriceHistoryInclude = 'sources' | 'insights' | 'reseller' | 'signals' | 'ownSold';
export type PriceConditionClass = 'new' | 'open_box' | 'refurb' | 'used' | 'graded' | 'unknown';
export type PriceAlertRuleKind =
  'price_at_or_below' | 'price_at_or_above' | 'drop_pct' | 'back_in_stock' | 'out_of_stock' | 'profit_at_or_above';

/** One UTC day of a series: min / max / last price in cents. */
export interface PriceDayBucket {
  day: string;
  min: number;
  max: number;
  last: number;
}

export interface PriceHistory {
  productId: string;
  key: string;
  title: string;
  brand: string | null;
  model: string | null;
  imageUrl: string | null;
  days: PriceHistoryDays;
  series: Partial<Record<PriceKind, PriceDayBucket[]>>;
  /** Per kind: current / lowest / highest ({ priceCents, at, source }), averageCents, percentOfRange, dropPct. */
  stats: Partial<Record<PriceKind, JsonObject>>;
  variants?: string[];
  conditions?: PriceConditionClass[];
  linked?: JsonObject[];
  /** Present for the matching `include` token only. */
  best?: JsonObject;
  bySource?: JsonObject;
  listPrice?: PriceDayBucket[];
  outOfStockDays?: string[];
  insights?: JsonObject;
  /** include=insights: per-window table, 30/90/180/365 days then all history (days 0): lowest, highest, avgCents, dropCount. */
  windows?: JsonObject[];
  /** include=sources: in/out-of-stock spans of the best retail source: { from, to, inStock }. */
  availability?: JsonObject[];
  reseller?: JsonObject | null;
  signals?: JsonObject;
  ownSold?: JsonObject;
}

export interface PriceHistoryQuery {
  /** A Crossly product key, e.g. `gtin:00012345678905`. Pass `key` or `productId`. */
  key?: string;
  productId?: string;
  days?: PriceHistoryDays;
  variant?: string;
  condition?: PriceConditionClass;
  /** Comma list of sources, insights, reseller, signals, ownSold. */
  include?: PriceHistoryInclude[] | string;
}

export interface PriceWatch {
  id: string;
  productId: string;
  key: string;
  title: string;
  imageUrl: string | null;
  targetPriceCents: number | null;
  note: string | null;
  createdAt: string;
  currentRetailCents: number | null;
  currentResaleActiveCents: number | null;
  inStock: boolean | null;
  avg30Cents: number | null;
  lowest90Cents: number | null;
  lowestEverCents: number | null;
  /** (current - avg30) / avg30, e.g. -0.12 = 12% under. */
  dropPct30: number | null;
  isLowest90: boolean;
  lastChangeAt: string | null;
  retailSourceUrl: string | null;
  ruleCount: number;
}

export interface PriceWatchInput {
  key?: string;
  productId?: string;
  /** Integer cents; null clears. */
  targetPriceCents?: number | null;
  note?: string | null;
}

export interface PriceWatchCreated {
  id: string;
  productId: string;
  targetPriceCents: number | null;
  note: string | null;
  created: boolean;
}

export interface PriceAlertRuleInput {
  kind: PriceAlertRuleKind;
  series?: PriceKind;
  /** Integer cents (price and profit kinds). */
  thresholdCents?: number | null;
  /** A fraction 0.02..0.9 (drop_pct). */
  thresholdPct?: number | null;
  platform?: string | null;
  /** 60..43200, or 0 to fire once. */
  rearmMinutes?: number;
}

export interface PriceAlertRule {
  id: string;
  watchId: string;
  kind: PriceAlertRuleKind;
  series: PriceKind;
  thresholdCents: number | null;
  thresholdPct: number | null;
  platform: string | null;
  rearmMinutes: number;
  active: boolean;
  lastFiredAt: string | null;
  lastFiredPriceCents: number | null;
  createdAt: string;
}

export interface PriceMatchCandidate {
  id: string;
  reason: 'title_tokens' | 'image' | 'extracted_unconfirmed' | 'ambiguous_alias';
  score: number | null;
  createdAt: string;
  product: { id: string; title: string; brand: string | null; imageUrl: string | null };
  other: { id: string | null; key: string | null; title: string | null; brand: string | null; imageUrl: string | null };
}

export interface PriceList<T> {
  data: T[];
}

export class PriceHistoryResource {
  constructor(private http: HttpClient) {}

  /** The price history of one item (404 when Crossly has never seen it). Needs `analytics:read`. */
  get(params: PriceHistoryQuery) {
    const { include, ...rest } = params;
    return this.http.request<PriceHistory>({
      method: 'GET',
      path: '/v1/price-history',
      query: { ...rest, ...(include ? { include: Array.isArray(include) ? include.join(',') : include } : {}) },
    });
  }

  /** Your price watchlist; `sort: 'drop'` puts the biggest drop against the 30-day average first. */
  listWatches(params: { sort?: 'recent' | 'drop' } = {}) {
    return this.http.request<PriceList<PriceWatch>>({ method: 'GET', path: '/v1/price-watches', query: params });
  }

  /** Watch an item (or update the target and note of one you already watch). Needs `analytics:write`. */
  addWatch(input: PriceWatchInput, opts: IdempotencyOpts = {}) {
    return this.http.request<PriceWatchCreated>({
      method: 'POST',
      path: '/v1/price-watches',
      body: input,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Change a watch's target price (cents) and/or note; null clears one. */
  updateWatch(
    watchId: string,
    input: { targetPriceCents?: number | null; note?: string | null },
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<{ ok: boolean }>({
      method: 'PATCH',
      path: `/v1/price-watches/${encodeURIComponent(watchId)}`,
      body: input,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Stop watching an item. */
  removeWatch(watchId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<{ ok: boolean }>({
      method: 'DELETE',
      path: `/v1/price-watches/${encodeURIComponent(watchId)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** The alert rules on one watch (up to 5). */
  listRules(watchId: string) {
    return this.http.request<PriceList<PriceAlertRule>>({
      method: 'GET',
      path: `/v1/price-watches/${encodeURIComponent(watchId)}/rules`,
    });
  }

  /** Add an alert rule to a watch (409 over 5 per watch or 500 per account). */
  createRule(watchId: string, input: PriceAlertRuleInput, opts: IdempotencyOpts = {}) {
    return this.http.request<PriceAlertRule>({
      method: 'POST',
      path: `/v1/price-watches/${encodeURIComponent(watchId)}/rules`,
      body: input,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Change an alert rule (the whole rule is re-validated), or switch it off with `active: false`. */
  updateRule(ruleId: string, input: Partial<PriceAlertRuleInput> & { active?: boolean }, opts: IdempotencyOpts = {}) {
    return this.http.request<PriceAlertRule>({
      method: 'PATCH',
      path: `/v1/price-alert-rules/${encodeURIComponent(ruleId)}`,
      body: input,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Delete an alert rule. */
  deleteRule(ruleId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<{ ok: boolean }>({
      method: 'DELETE',
      path: `/v1/price-alert-rules/${encodeURIComponent(ruleId)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Open "is this the same item?" suggestions on your watchlist. */
  listMatches(params: { limit?: number } = {}) {
    return this.http.request<PriceList<PriceMatchCandidate>>({
      method: 'GET',
      path: '/v1/price-matches',
      query: params,
    });
  }

  /** Answer a suggestion: confirm merges the two products' histories, reject drops it. */
  decideMatch(matchId: string, decision: 'confirm' | 'reject', opts: IdempotencyOpts = {}) {
    return this.http.request<{ ok: boolean }>({
      method: 'POST',
      path: `/v1/price-matches/${encodeURIComponent(matchId)}`,
      body: { decision },
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
