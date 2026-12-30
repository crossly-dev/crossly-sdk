/**
 * Shared types across resources.
 *
 * Resource-specific payloads (InventoryItem, Listing, etc.) live in their
 * own resource files — we don't model every field here. The SDK's contract
 * is: methods accept and return JSON-shaped objects matching the v1 API.
 * For exact server-side types, see the OpenAPI schema served by the api.
 */

/** Common pagination input. */
export interface PaginationParams {
  page?: number;
  limit?: number;
}

/** Most list endpoints return this shape. */
export interface Paginated<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    /** @deprecated Alias of `totalPages`, sent only by `GET /v1/inventory` (its original name). Read `totalPages`. */
    pages?: number;
  };
}

/** Marketplace platform IDs supported by Crossly. */
export type Platform =
  | 'poshmark'
  | 'mercari'
  | 'depop'
  | 'grailed'
  | 'vinted'
  | 'whatnot'
  | 'vestiaire'
  | 'offerup'
  | 'facebook'
  | 'ebay'
  | 'etsy'
  | 'shopify'
  | 'amazon'
  | 'walmart';

/**
 * Loose JSON object — used for endpoint responses whose exact shape isn't
 * worth modelling (raw analytics, platform-specific data blobs, etc.).
 * Callers can narrow at the call site.
 */
export type JsonObject = Record<string, unknown>;

// ─── Analytics + Books (docs/ANALYTICS-API.md) ───────────────────────────────
//
// Minimal mirrors of the payloads in @crosslister/shared/analytics: the published SDK has no runtime dependency on
// the monorepo, so the top-level shape of each payload is restated here. Nested rows the SDK does not model are
// `JsonObject`; the OpenAPI schema is the full reference. Money is integer CENTS (`*Cents`), rates are fractions
// 0-1, dates are YYYY-MM-DD in the request `tz`.

/** The `{ data }` envelope every analytics-overhaul /v1 route answers with. */
export interface DataEnvelope<T> {
  data: T;
}

/** The global analytics filters every analytics GET accepts (csv params take an array or a comma string). */
export interface AnalyticsQueryParams {
  range?: '7d' | '30d' | '90d' | '1y' | 'ytd' | 'all' | 'custom';
  /** YYYY-MM-DD; only with range 'custom'. */
  from?: string;
  to?: string;
  compare?: 'prev' | 'yoy' | 'none' | 'custom';
  cmpFrom?: string;
  cmpTo?: string;
  labels?: string[] | string;
  platforms?: string[] | string;
  category?: string;
  brand?: string;
  /** IANA time zone for day boundaries. Default UTC. */
  tz?: string;
}

export type DeltaState = 'up' | 'down' | 'flat' | 'new' | 'insufficient' | 'none';
export interface Delta {
  state: DeltaState;
  /** Relative change (amounts, counts, days). Null for rates, which use `pp`. */
  pct: number | null;
  /** Percentage-point change, for rates. */
  pp: number | null;
  prev: number | null;
  good: boolean | null;
}
export interface MetricValue {
  value: number | null;
  n?: number;
  delta: Delta;
}
export interface AnalyticsPeriod {
  from: string;
  to: string;
  tz: string;
  granularity: 'day' | 'week' | 'month';
  compare: { from: string; to: string } | null;
}
/**
 * What every analytics and books response says about its totals: the store currency all of its summed amounts are
 * in (each sale converted at the exchange rate of its own day), and how many completed sales those sums leave out
 * because their currency has no exchange rate. The API always sends both.
 */
export interface MoneyTotals {
  /** ISO 4217, upper-case. */
  currency: string;
  unconvertedSales: number;
}
export interface DataHealth {
  detailsPendingSales: number;
  costMissingSoldUnits: number;
  estimatedFeeSales: number;
  /** Completed sales in no total: their currency has no exchange rate into the store currency. */
  unconvertedSales: number;
  /** @deprecated The same number as `unconvertedSales`. It counted every non-USD sale before totals were converted. */
  nonUsdSales: number;
  statsCoverage: { platform: string; semantics: 'lifetime' | 'rolling7d' | 'rolling30d' | 'clicks' | 'none'; listings: number }[];
}
export interface AnalyticsInsight {
  id: string;
  severity: 'info' | 'warn' | 'opportunity';
  title: string;
  body: string;
  metricId?: string;
  action?: { label: string; href: string };
  /**
   * What the rule fired about: the marketplace, the category, the listing age it counted from; the listing, its
   * title and the target price / markdown (item.markdown-suggested); the weekday (0 = Sunday) and first hour of
   * the best window to list (timing.best-window).
   */
  subject?: {
    platform?: string;
    category?: string;
    ageDays?: number;
    listingId?: string;
    title?: string;
    weekday?: number;
    hour?: number;
    priceCents?: number;
    pctOff?: number;
  };
}
export interface SellThroughCohort {
  window: { from: string; to: string };
  maturityDays: number;
  rate: number | null;
  sold: number;
  n: number;
  immature: number;
  prev: { rate: number | null; n: number } | null;
  delta: Delta;
}
export interface AnalyticsPage {
  page: number;
  size: number;
  total: number;
}

export interface OverviewPayload extends MoneyTotals {
  period: AnalyticsPeriod;
  kpis: Record<
    | 'netSales' | 'netProfit' | 'unitsSold' | 'asp' | 'marginRate' | 'sellThroughRate' | 'medianDaysToSell'
    | 'activeListings' | 'takeRate',
    MetricValue
  >;
  series: {
    points: { date: string; netSalesCents: number; netProfitCents: number; unitsSold: number; listedCount: number }[];
    compare: { date: string; netSalesCents: number; netProfitCents: number }[] | null;
  };
  byPlatform: {
    platform: string;
    netSalesCents: number;
    netProfitCents: number;
    unitsSold: number;
    aspCents: number | null;
    takeRate: number | null;
    medianDaysToSell: number | null;
    share: number;
    /** The platform's real marketplace fees on completed sales, in cents. */
    feesCents: number;
    /** Sales on this platform still waiting on details (no money yet). */
    pendingDetailsCount: number;
  }[];
  /** The period's total marketplace fees, in cents. */
  feesCents: number;
  /** Sales cancelled in the period (the cancel rate is cancelledCount / (kpis.unitsSold + cancelledCount)). */
  cancelledCount: number;
  topCategories: JsonObject[];
  topBrands: JsonObject[];
  topItems: JsonObject[];
  byStore: JsonObject[] | null;
  sellThrough: SellThroughCohort;
  health: DataHealth;
  insights: AnalyticsInsight[];
}

export interface PerformanceParams extends AnalyticsQueryParams {
  status?: 'all' | 'active' | 'sold' | 'unsold' | 'ended';
  q?: string;
  sort?:
    | 'lastActivity' | 'title' | 'price' | 'daysListed' | 'views' | 'favorites' | 'offers' | 'unitsSold'
    | 'netSales' | 'netProfit' | 'margin' | 'daysToSell' | 'health';
  dir?: 'asc' | 'desc';
  page?: number;
  size?: 25 | 50 | 100;
  minDays?: number;
}
export interface PerformancePayload extends MoneyTotals {
  period: AnalyticsPeriod;
  /**
   * One row per listing: channels, views, favorites, offers, conversations, units, net sales/profit, margin,
   * healthScore 0-100, sellProbability 0-1 (chance a live listing sells in the next 30 days; null when sold, ended
   * or live nowhere). `offers` and `conversations` are counts within the period (offers received, threads whose
   * first message was sent in it), like the money.
   */
  rows: JsonObject[];
  page: AnalyticsPage;
  totals: { listings: number; sold: number; unitsSold: number; netSalesCents: number; netProfitCents: number | null };
  unlinkedSales: { count: number; netSalesCents: number };
  health: DataHealth;
}

/** The item deep-dive: listing, inventory, channels, timeline, engagement, price, comps, money, offers, experiments. */
export interface ItemAnalyticsPayload extends MoneyTotals {
  listing: JsonObject;
  inventory: JsonObject[];
  channels: JsonObject[];
  coverage: { live: number; connectedNotListed: string[] };
  timeline: JsonObject[];
  engagement: JsonObject;
  price: JsonObject;
  comps: JsonObject;
  money: JsonObject;
  daysOnMarket: { value: number | null; categoryMedian: number | null; percentile: number | null };
  offers: JsonObject[];
  messages: JsonObject;
  experiments: { id: string; name: string; status: string; armLabel: string }[];
  suggestions: AnalyticsInsight[];
  /**
   * The predictive read; null for a sold item. sellProbability30d 0-1 (null when live nowhere), basis
   * category | store | prior, n price runs, soldMedianCents, curve [{ lo, hi, n, sold, p30 }] of ask / sold median,
   * markdown { targetCents, pctOff, p30Now, p30At } | null.
   */
  prediction?: JsonObject | null;
  /** timelineTruncated: the timeline hit its 300-event cap (older events are not in `timeline`). */
  meta: { timelineTruncated: boolean };
}

/** A significance test, observational (compare) or from an experiment (docs/ANALYTICS-EXPERIMENTS.md §4). */
export interface StatResult {
  metric: string;
  a: { value: number | null; n: number; events: number };
  b: { value: number | null; n: number; events: number };
  lift: number | null;
  ci95: [number, number] | null;
  pValue: number | null;
  verdict: 'b_better' | 'a_better' | 'no_difference' | 'leading_b' | 'leading_a' | 'insufficient';
  reason: string | null;
  observational: boolean;
}
export interface CompareParams {
  /** 2-4 listing ids; the first is arm A. */
  ids: string[];
  align?: 'age' | 'calendar';
  platform?: string;
  tz?: string;
}
/** One listing's column in a compare (shared CompareColumn). */
export interface CompareColumn {
  listingId: string;
  title: string;
  imageUrl: string | null;
  priceCents: number | null;
  status: string;
  photoCount: number;
  titleLength: number;
  descriptionLength: number;
  qualityScore: number;
  channels: string[];
  daysListed: number | null;
  views: number | null;
  favorites: number | null;
  offers: number;
  favoriteRate: number | null;
  viewToOfferRate: number | null;
  sold: boolean;
  daysToSell: number | null;
  netProfitCents: number | null;
  viewsPerDay: number | null;
}
export interface ComparePayload extends MoneyTotals {
  columns: CompareColumn[];
  curves: { listingId: string; points: { x: number | string; views: number | null; favorites: number | null }[] }[];
  differences: { field: string; values: (string | number | null)[] }[];
  tests: { metric: 'favoriteRate' | 'viewToOfferRate' | 'viewsPerDay'; result: StatResult }[];
  experimentIds: string[];
}

export interface MarketplaceRow {
  platform: string;
  connected: boolean;
  activeListings: number;
  staleListings: number;
  /** The period's real marketplace fee sum on this platform, in cents (same number as the overview's byPlatform row). */
  feesCents: number;
  metrics: Record<string, MetricValue>;
  viewsSemantics: 'lifetime' | 'rolling7d' | 'rolling30d' | 'clicks' | 'none';
}
export interface MarketplacesParams extends AnalyticsQueryParams {
  /** 2-3 platform ids for the head-to-head. */
  vs?: string[] | string;
  /** A MarketplaceRow.metrics key. Default netSales. */
  sort?:
    | 'netSales' | 'netProfit' | 'unitsSold' | 'asp' | 'takeRate' | 'marginRate' | 'shippingSubsidy' | 'medianDaysToSell'
    | 'sellThroughRate' | 'cancelRate' | 'returnRate' | 'offerAcceptRate' | 'avgOfferPctOfAsk' | 'viewsPerListingDay'
    | 'favoriteRate' | 'platform' | 'activeListings' | 'staleListings';
  dir?: 'asc' | 'desc';
}
export interface MarketplacesPayload extends MoneyTotals {
  period: AnalyticsPeriod;
  rows: MarketplaceRow[];
  headToHead: JsonObject | null;
  health: DataHealth;
  insights: AnalyticsInsight[];
  /** The period's returns by order platform, sold listing's main category and reason, most first (top 50). */
  returnReasons: { platform: string; category: string | null; reason: string | null; returns: number }[];
}
export interface MarketplaceDetailPayload extends MoneyTotals {
  period: AnalyticsPeriod;
  platform: string;
  row: MarketplaceRow;
  series: { date: string; netSalesCents: number; netProfitCents: number; unitsSold: number; feesCents: number }[];
  feeBreakdown: {
    feesCents: number;
    shippingCostCents: number;
    shippingChargedCents: number;
    refundsCents: number;
    cogsCents: number;
  };
  daysToSellHistogram: { bucket: string; count: number }[];
  priceRealization: { bucket: string; count: number }[];
  categories: JsonObject[];
  topItems: JsonObject[];
  atRisk: JsonObject[];
  heatmap: { dow: number; hour: number; sales: number }[];
  offers: JsonObject;
}

export interface OffersParams extends AnalyticsQueryParams {
  /** Only this marketplace (a platform id). */
  platform?: string;
}
/** Analytics > Offers. Converted = an accepted or countered offer followed by a completed sale within 14 days. */
export interface OffersPayload extends MoneyTotals {
  period: AnalyticsPeriod;
  platform: string | null;
  /** offers, offersSent, offerAcceptRate, avgOfferPctOfAsk, offerConvertRate, offerGrossSales, offerNetProfit, offerDiscountGiven. */
  kpis: Record<string, MetricValue>;
  totals: JsonObject;
  series: { date: string; received: number; sent: number; accepted: number; converted: number; grossCents: number; netProfitCents: number }[];
  byPlatform: JsonObject[];
  /** One row per who answered: manual, workflow (per workflowId), rule, detected_event, marketplace, expired, open. */
  bySource: JsonObject[];
  /** One row per discount-from-ask band: 0-5%, 5-10%, 10-15%, 15-20%, 20-30%, 30%+. */
  discountBands: JsonObject[];
  bestBand: string | null;
}

export type SegmentDim =
  | 'category' | 'subcategory' | 'brand' | 'condition' | 'size' | 'source' | 'department' | 'priceBand' | 'ageBand'
  | 'label' | 'tag' | 'buyer_region';
export interface SegmentsParams extends AnalyticsQueryParams {
  dim?: SegmentDim;
  /** margin (alias marginRate) = SegmentRow.marginRate; sellThrough = the cohort rate; label = A-Z; share = of net sales. Default netSales. */
  sort?:
    | 'netSales' | 'netProfit' | 'unitsSold' | 'sellThrough' | 'medianDaysToSell' | 'margin' | 'marginRate' | 'roi'
    | 'asp' | 'listedCount' | 'activeCount' | 'share' | 'label';
  dir?: 'asc' | 'desc';
  /** Minimum sample for a row to count as a winner or loser. Default 3. */
  minN?: number;
  q?: string;
}
export interface SegmentsPayload extends MoneyTotals {
  period: AnalyticsPeriod;
  dim: SegmentDim;
  rows: JsonObject[];
  other: JsonObject | null;
  health: DataHealth;
  insights: AnalyticsInsight[];
}
export interface SegmentDetailPayload extends MoneyTotals {
  period: AnalyticsPeriod;
  dim: SegmentDim;
  key: string;
  label: string;
  row: JsonObject;
  series: { date: string; netSalesCents: number; unitsSold: number; listedCount: number }[];
  byPlatform: OverviewPayload['byPlatform'];
  daysToSellHistogram: { bucket: string; count: number }[];
  priceBands: { band: string; unitsSold: number; sellThroughRate: number | null; n: number }[];
  topItems: JsonObject[];
  unsold: JsonObject[];
}

export interface InventoryAnalyticsParams extends AnalyticsQueryParams {
  maturity?: 30 | 60 | 90;
}
export interface InventoryAnalyticsPayload extends MoneyTotals {
  aging: JsonObject;
  worst: JsonObject[];
  shelf: { points: JsonObject[]; since: string | null };
  sellThrough: SellThroughCohort;
  velocity: { points: { date: string; listed: number; sold: number }[] };
  health: DataHealth;
  /** The resolved window; `granularity` is the velocity series' step. */
  period: AnalyticsPeriod;
}

// Experiments (docs/ANALYTICS-EXPERIMENTS.md §5)
export type ExperimentKind = 'split' | 'sequential';
export type ExperimentField =
  | 'title' | 'price' | 'photos' | 'description' | 'shipping' | 'category' | 'marketplace' | 'other';
export type ExperimentMetric =
  | 'favorite_rate' | 'view_to_offer_rate' | 'views_per_day' | 'favorites_per_day' | 'offers_per_day' | 'sale';
export interface CreateExperimentInput {
  name: string;
  hypothesis?: string;
  kind: ExperimentKind;
  field: ExperimentField;
  primaryMetric: ExperimentMetric;
  /** Default 14, 7-60. */
  plannedDays?: number;
  /** split: 2-4 distinct platform listings; sequential: exactly 1. */
  arms: { label?: 'A' | 'B' | 'C' | 'D'; platformListingId: string }[];
  /** Sequential only: when the change happens (ISO 8601). Default now. */
  changeAt?: string;
  /** Sequential price tests only: apply this new price (integer CENTS). */
  applyPrice?: { newPriceCents: number };
}
export interface ExperimentSummary {
  id: string;
  name: string;
  kind: ExperimentKind;
  field: ExperimentField;
  primaryMetric: ExperimentMetric;
  status: 'draft' | 'running' | 'stopped' | 'concluded';
  startedAt: string | null;
  daysRunning: number;
  arms: number;
  verdict: StatResult['verdict'];
  winnerLabel: string | null;
}
/** A list row: the summary plus the planned end and the arm thumbnail strip. */
export interface ExperimentListRow extends ExperimentSummary {
  plannedEndAt: string | null;
  armThumbs: { label: string; imageUrl: string | null; title: string | null }[];
}
/** One arm of an experiment with its measured numbers (shared ExperimentArmResult). */
export interface ExperimentArmResult {
  id: string;
  label: string;
  listingId: string | null;
  platformListingId: string | null;
  platform: string | null;
  title: string;
  imageUrl: string | null;
  /** The arm's field values when it started (title, priceCents, photos, ...). */
  snapshot: JsonObject;
  window: { start: string | null; end: string | null };
  exposureDays: number;
  views: number | null;
  favorites: number | null;
  offers: number;
  sold: boolean;
  daysToSale: number | null;
  rates: Record<ExperimentMetric, number | null>;
}
export interface ExperimentDetail extends Omit<ExperimentSummary, 'arms'> {
  hypothesis: string | null;
  notes: string | null;
  plannedEndAt: string | null;
  stoppedAt: string | null;
  conclusion: string | null;
  winnerArmId: string | null;
  caveat: 'before_after' | 'cross_marketplace' | null;
  arms: ExperimentArmResult[];
  /** One result per non-A arm, in arm order. */
  primary: StatResult[];
  /** Ordered by metric, then by non-A arm: [m1 vs B, m1 vs C, m2 vs B, ...]. */
  guardrails: StatResult[];
  daily: { date: string; armId: string; views: number | null; favorites: number | null; offers: number }[];
  recommendation: { action: 'keep_running' | 'declare_winner' | 'stop_no_difference' | 'extend'; text: string };
}

// Books (docs/ANALYTICS-BOOKS.md §4-§5)
export type BooksPeriod =
  | 'fy' | 'ytd' | 'q1' | 'q2' | 'q3' | 'q4'
  | 'm01' | 'm02' | 'm03' | 'm04' | 'm05' | 'm06' | 'm07' | 'm08' | 'm09' | 'm10' | 'm11' | 'm12';
export interface BooksLine {
  key: string;
  label: string;
  scheduleCLine: string | null;
  cents: number;
  drill: { kind: 'sales' | 'expenses' | 'mileage' | 'shipping'; filter: Record<string, string> } | null;
}
export interface BooksPayload extends MoneyTotals {
  year: number;
  /** The local year of the seller's earliest visible sale (archived included); null with no sales. */
  firstSaleYear: number | null;
  period: BooksPeriod;
  /**
   * The tax profile's accounting method every number is on. cash: revenue when paid out, inventory cost when bought
   * (cost of goods = one `inventoryPurchases` line). accrual: revenue when sold, cost when sold, refunds on their day.
   */
  method: 'cash' | 'accrual';
  range: { from: string; to: string; tz: string };
  prevRange: { from: string; to: string };
  kpis: Record<'grossSales' | 'refunds' | 'netSales' | 'grossProfit' | 'netProfit' | 'marginRate' | 'setAside', MetricValue>;
  pnl: {
    income: BooksLine[];
    cogs: BooksLine[];
    grossProfit: number;
    expenses: BooksLine[];
    totalExpenses: number;
    netProfit: number;
  };
  monthly: JsonObject[];
  byMarketplace: JsonObject[];
  cogsDetail: JsonObject;
  mileage: { miles: number; ratePerMile: number; deductionCents: number; trips: number };
  expensesTotals: { category: string; label: string; scheduleCLine: string; cents: number; count: number }[];
  estimatedTax: JsonObject;
  salesTax: JsonObject;
  health: DataHealth & { businessInfoMissing: boolean; taxProfileMissing: boolean };
  /**
   * Rentals and tips in the books: rentals { bookings, incomeCents (line 1), feesCents (line 10), postageCents,
   * damageRecoveredCents and depositsForfeitedCents (line 6), depositsHeldCents (a liability) }, tips { count,
   * cents (line 1), feesCents }, giftCardLiabilityCents (null until stores sell gift cards).
   */
  programs?: JsonObject;
}
export interface BooksQueryParams {
  /** Tax year. Default the current year. */
  year?: number;
  period?: BooksPeriod;
  tz?: string;
}
export interface ExpenseInput {
  /** YYYY-MM-DD. */
  date: string;
  /** Integer CENTS, >= 0. */
  amountCents: number;
  /** An expense category id (supplies, postage, software_subscriptions...); car_truck is computed from mileage. */
  category: string;
  vendor?: string | null;
  description?: string | null;
  receiptUrl?: string | null;
  recurring?: 'monthly' | 'yearly' | null;
  recurringUntil?: string | null;
}
export interface Form1099kInput {
  year: number;
  platform: string;
  /** Integer CENTS, as printed on the form. */
  grossReportedCents: number;
  transactionsReported?: number | null;
  notes?: string | null;
}
export interface TaxProfileInput {
  timezone?: string;
  filingStatus?: 'single' | 'married_joint' | 'married_separate' | 'head_of_household' | null;
  /** 2-letter state code. */
  state?: string | null;
  /** Basis points: 2500 = 25%. */
  setAsideRateBps?: number;
  federalRateBps?: number | null;
  stateRateBps?: number | null;
  accountingMethod?: 'cash' | 'accrual';
  businessName?: string | null;
  ein?: string | null;
  address?: string | null;
}
