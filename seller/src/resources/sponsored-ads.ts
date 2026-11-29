/**
 * Sponsored Listings + Boost — `/api/v1/sponsored-ads/*` (PAT scopes
 * `ads:read` / `ads:write`). The programmatic twin of Hub → Ads.
 *
 * SPONSORED LISTINGS is pay-per-click on Crossly itself: your campaign's
 * listings compete in a second-price auction (bid × quality) for labelled
 * slots in search, browse, product pages and the home rail. You pay only for
 * clicks — never more than your bid, usually the price needed to beat the next
 * ad — and only from your ad funds: the prepaid ad balance (add funds with
 * `createTopUpLink`; ad credit is spent first) and/or CBX, as the deployment
 * is configured (`getFunds().rails`). Bot clicks, your own
 * clicks and repeat clicks within 24h are free, and budgets are never
 * overshot. A Crossly purchase of the advertised listing within 7 days of a
 * click by the same buyer counts as an attributed order.
 *
 * BOOST is pay on sale: an extra 1–20% fee on a listing, taken only when it
 * sells on Crossly, for a bounded (≤10%) organic ranking lift.
 *
 * (Offsite ads for CBX merchants are `client.ads`, a different product.)
 */
import type { HttpClient, IdempotencyOpts, JsonObject } from './_shared.js';
import type {
  CreateSponsoredAdBoostRemoveResponse,
  GetSponsoredAdBillingResponse,
  GetSponsoredAdBillingStatementResponse,
  GetSponsoredAdFundResponse,
  ListSponsoredAdBillingStatementsResponse,
  ListSponsoredAdBoostsResponse,
  ListSponsoredAdCampaignsResponse,
  ListSponsoredAdListingsResponse,
  SponsoredAdCampaignResponse,
  SponsoredAdResponse,
  UpdateSponsoredAdBoostResponse,
} from '../generated/api-types.js';

export type AdPlacement = 'search' | 'browse' | 'product_page' | 'home_rail' | 'storefront' | 'worlds_surface';
export type AdGoal = 'sales' | 'visits';
export type AdDevice = 'mobile' | 'desktop' | 'app';
export type AdsHistoryKind = 'topup' | 'charge' | 'credit' | 'refund' | 'boost_fee';

export interface AdsSettingsUpdate {
  /** Pause / resume every ad at once (campaign states are kept). */
  adsPaused?: boolean;
  /** The most all campaigns together may spend in a UTC day; null = no cap. */
  accountDailyCapCents?: number | null;
  /** What a new campaign starts with. */
  defaultBidStrategy?: 'auto' | 'manual';
  autoTopup?: AdsAutoTopUp;
  /** Only while both billing rails are live. */
  railPreference?: 'cash_first' | 'cbx_first';
}

export interface AdsAutoTopUp {
  enabled: boolean;
  /** Top up when the ad balance drops below this. */
  thresholdCents?: number;
  /** How much to add (500–1000000). */
  amountCents?: number;
}
export type AdCampaignStatus = 'draft' | 'active' | 'paused' | 'ended' | 'out_of_budget';

export interface AdKeyword {
  keyword: string;
  matchType?: 'broad' | 'phrase' | 'exact';
  /** A negative keyword keeps the campaign OFF searches that match it. */
  negative?: boolean;
  bidCents?: number | null;
}

export interface AdCampaignListingInput {
  platformListingId: string;
  /** Overrides the campaign's default bid for this listing (5–10000 cents). */
  bidCents?: number | null;
  status?: 'active' | 'paused';
  /** Boost this listing too (pay on sale), 100–2000 bps; null clears it, omitted leaves it. */
  boostBps?: number | null;
}

/** A Worlds place a campaign promotes in Crossly World's directory: your showroom (its id) or a convention you host. */
export interface AdCampaignWorldTarget {
  kind: 'showroom' | 'convention';
  id: string;
  /** Overrides the campaign's default bid for this place (5–10000 cents). */
  bidCents?: number | null;
  status?: 'active' | 'paused';
}

export interface AdCampaignCreate {
  name: string;
  /** At least 100 (= $1). */
  dailyBudgetCents: number;
  totalBudgetCents?: number | null;
  /** 5–10000. Under bidStrategy "auto" this is the MAX bid. */
  defaultBidCents: number;
  /** Default: your account's default bidding (`getSettings`). */
  bidStrategy?: 'manual' | 'auto';
  goal?: AdGoal;
  targetCategories?: string[];
  /** ISO country codes. */
  targetRegions?: string[];
  targetDevices?: AdDevice[];
  startsAt?: string | null;
  endsAt?: string | null;
  placements?: AdPlacement[];
  /** At least one listing or one world target; a catalog boost has neither. */
  listings?: AdCampaignListingInput[];
  keywords?: AdKeyword[];
  /** Showrooms and conventions to promote in Crossly World. Replaces the set on update. */
  worldTargets?: AdCampaignWorldTarget[];
  /**
   * What the campaign promotes: `listings` (default) or one wholesale catalog (`targetCatalogId`), ranked Sponsored
   * in the wholesale directory and billed per click. Set on create only.
   */
  targetType?: 'listings' | 'wholesale_catalog';
  /** Your wholesale catalog's id, when targetType is `wholesale_catalog`. */
  targetCatalogId?: string | null;
  /** Launch now (default) or keep as a draft. */
  status?: 'active' | 'draft';
}

export type AdCampaignUpdate = Partial<Omit<AdCampaignCreate, 'status' | 'targetType' | 'targetCatalogId'>>;

export interface AdRange {
  /** YYYY-MM-DD, inclusive. Default: 30 days ending `to`. */
  from?: string;
  /** YYYY-MM-DD, inclusive. Default: today (UTC). */
  to?: string;
}

/** The report's numbers for any row: raw sums plus CTR (0..1), average CPC and ROAS (null with no spend). */
export interface AdKpis {
  spendCents: number;
  impressions: number;
  clicks: number;
  ctr: number;
  avgCpcCents: number;
  orders: number;
  revenueCents: number;
  roas: number | null;
}

/**
 * One boosted wholesale catalog in the report. Impressions count once per viewer per day; orders are trade orders
 * with you within 7 days of a catalog click by the same buyer.
 */
export interface AdCatalogReportRow extends AdKpis {
  campaignId: string;
  campaignName: string;
  catalogId: string;
  catalogName: string;
  catalogSlug: string | null;
}

export interface AdCampaignReportRow extends AdKpis {
  campaignId: string;
  name: string;
  status: AdCampaignStatus;
  targetType: 'listings' | 'wholesale_catalog';
}

export interface AdsReport {
  range: { from: string; to: string };
  totals: AdKpis;
  daily: Array<AdKpis & { day: string }>;
  campaigns: AdCampaignReportRow[];
  catalogs: AdCatalogReportRow[];
}

const enc = encodeURIComponent;

export class SponsoredAdsResource {
  constructor(private http: HttpClient) {}

  /** Campaigns with status, pacing, budgets and stats for the range. */
  listCampaigns(range: AdRange = {}) {
    return this.http.request<ListSponsoredAdCampaignsResponse>({ method: 'GET', path: '/v1/sponsored-ads/campaigns', query: { ...range } });
  }

  /** Create a campaign (launches unless status: 'draft'); a catalog boost with `targetType: 'wholesale_catalog'`. With no ad funds to pay for clicks it waits as out_of_budget. */
  createCampaign(body: AdCampaignCreate, opts: IdempotencyOpts = {}) {
    return this.http.request<SponsoredAdCampaignResponse>({ method: 'POST', path: '/v1/sponsored-ads/campaigns', body, idempotencyKey: opts.idempotencyKey });
  }

  /** One campaign with its listings (bid, suggested bid, per-listing stats) and keywords; a catalog boost adds `catalogs` (per catalog KPIs). */
  getCampaign(id: string, range: AdRange = {}) {
    return this.http.request<SponsoredAdCampaignResponse>({ method: 'GET', path: `/v1/sponsored-ads/campaigns/${enc(id)}`, query: { ...range } });
  }

  /** Edit a campaign. `listings` / `keywords`, when given, replace the current set. */
  updateCampaign(id: string, body: AdCampaignUpdate) {
    return this.http.request<SponsoredAdCampaignResponse>({ method: 'PATCH', path: `/v1/sponsored-ads/campaigns/${enc(id)}`, body });
  }

  /** active (launch / resume), paused, or ended (final). */
  setCampaignStatus(id: string, status: 'active' | 'paused' | 'ended') {
    return this.http.request<SponsoredAdCampaignResponse>({ method: 'POST', path: `/v1/sponsored-ads/campaigns/${enc(id)}/status`, body: { status } });
  }

  pauseCampaign(id: string) {
    return this.setCampaignStatus(id, 'paused');
  }

  resumeCampaign(id: string) {
    return this.setCampaignStatus(id, 'active');
  }

  /** Copy a campaign as a new draft. */
  duplicateCampaign(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<SponsoredAdCampaignResponse>({ method: 'POST', path: `/v1/sponsored-ads/campaigns/${enc(id)}/duplicate`, idempotencyKey: opts.idempotencyKey });
  }

  /** Totals (spend, impressions, clicks, CTR, avg CPC, orders, revenue, ROAS), daily series, per campaign, per boosted catalog. */
  report(range: AdRange = {}) {
    return this.http.request<{ data: AdsReport }>({ method: 'GET', path: '/v1/sponsored-ads/report', query: { ...range } });
  }

  /** Wholesale catalog boosts only: the catalog campaigns and one row per boosted catalog (from the report). */
  async catalogBoostReport(range: AdRange = {}) {
    const { data } = await this.http.request<{ data: AdsReport }>({ method: 'GET', path: '/v1/sponsored-ads/report', query: { ...range } });
    return { range: data.range, campaigns: data.campaigns.filter((c) => c.targetType === 'wholesale_catalog'), catalogs: data.catalogs };
  }

  /** Per-listing performance across campaigns; `meta.suggestions` = listings worth sponsoring. */
  listings(range: AdRange = {}) {
    return this.http.request<ListSponsoredAdListingsResponse>({ method: 'GET', path: '/v1/sponsored-ads/listings', query: { ...range } });
  }

  /** Headroom, unbilled spend, settlement charges, daily spend, grants, and `funds`. `refresh` re-reads the balance. */
  billing(params: { refresh?: boolean } = {}) {
    return this.http.request<GetSponsoredAdBillingResponse>({ method: 'GET', path: '/v1/sponsored-ads/billing', query: params.refresh ? { refresh: 'true' } : {} });
  }

  /** Boosted (pay-on-sale) listings with sales and fees so far. */
  listBoosts() {
    return this.http.request<ListSponsoredAdBoostsResponse>({ method: 'GET', path: '/v1/sponsored-ads/boosts' });
  }

  /** Boost listings (or change their rate). upliftBps 100–2000 = 1–20%, charged only when the listing sells. */
  setBoosts(platformListingIds: string[], upliftBps: number) {
    return this.http.request<UpdateSponsoredAdBoostResponse>({ method: 'PUT', path: '/v1/sponsored-ads/boosts', body: { platformListingIds, upliftBps } });
  }

  /** Stop boosting listings. */
  removeBoosts(platformListingIds: string[]) {
    return this.http.request<CreateSponsoredAdBoostRemoveResponse>({ method: 'POST', path: '/v1/sponsored-ads/boosts/remove', body: { platformListingIds } });
  }

  // ─── Funds, billing history, statements, quick settings (write/ads-billing.ts) ───

  /** The billing rails in effect, ad balance, ad credit, CBX, unbilled clicks, auto top-up, payment method, refundable. */
  getFunds(params: { refresh?: boolean } = {}) {
    return this.http.request<GetSponsoredAdFundResponse>({ method: 'GET', path: '/v1/sponsored-ads/funds', query: params.refresh ? { refresh: 'true' } : {} });
  }

  /** Top-ups, click charges (how each was paid), credits, refunds and Boost fees, newest first. Page with `meta.nextBefore`. */
  billingHistory(params: { kind?: AdsHistoryKind; before?: string; limit?: number } = {}) {
    return this.http.request<{ data: JsonObject[]; meta?: { nextBefore: string | null } }>({
      method: 'GET',
      path: '/v1/sponsored-ads/billing/history',
      query: { ...params },
    });
  }

  /** Months (YYYY-MM) with ad billing activity. */
  listStatements() {
    return this.http.request<ListSponsoredAdBillingStatementsResponse>({ method: 'GET', path: '/v1/sponsored-ads/billing/statements' });
  }

  /** One month's statement as JSON. The PDF is GET /v1/sponsored-ads/billing/statements/:month/pdf (`statementPdfPath`). */
  getStatement(month: string) {
    return this.http.request<GetSponsoredAdBillingStatementResponse>({ method: 'GET', path: `/v1/sponsored-ads/billing/statements/${enc(month)}` });
  }

  /** The api path of a month's statement PDF (fetch it with your token to download). */
  statementPdfPath(month: string): string {
    return `/v1/sponsored-ads/billing/statements/${enc(month)}/pdf`;
  }

  /** The api path of one top-up's receipt PDF (the top-up id from billingHistory; fetch it with your token). */
  receiptPdfPath(topupId: string): string {
    return `/v1/sponsored-ads/billing/topups/${enc(topupId)}/receipt`;
  }

  /** A Stripe Checkout link that adds `amountCents` to the ad balance once the seller pays it. Nothing is charged before. */
  createTopUpLink(body: { amountCents: number; returnUrl?: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: { topupId: string; url: string; checkoutSessionId: string } }>({
      method: 'POST',
      path: '/v1/sponsored-ads/billing/topup-link',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Turn auto top-up on or off, with its threshold and amount. */
  setAutoTopUp(body: AdsAutoTopUp) {
    return this.http.request<SponsoredAdResponse>({ method: 'PUT', path: '/v1/sponsored-ads/billing/auto-topup', body });
  }

  /** Quick settings: pause all, account daily cap (and spent today), default bidding, auto top-up. */
  getSettings() {
    return this.http.request<SponsoredAdResponse>({ method: 'GET', path: '/v1/sponsored-ads/settings' });
  }

  updateSettings(body: AdsSettingsUpdate) {
    return this.http.request<SponsoredAdResponse>({ method: 'PATCH', path: '/v1/sponsored-ads/settings', body });
  }

  /** Pause every ad at once (campaign states are kept). */
  pauseAll() {
    return this.updateSettings({ adsPaused: true });
  }

  resumeAll() {
    return this.updateSettings({ adsPaused: false });
  }
}
