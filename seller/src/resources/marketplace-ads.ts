/**
 * Marketplace ads across every marketplace — `/api/v1/marketplace-ads/*` (PAT scopes `ads:read` / `ads:write`).
 *
 * `list()` is one view of your campaigns on eBay, Depop, Poshmark and every marketplace the ads registry wires, with
 * listings enrolled, sales while promoted and estimated ad fees; a marketplace Crossly cannot manage yet comes back
 * as one `kind: 'platform'` row with its state. `enrol()` adds and removes listings as one reviewed change (pass
 * `dryRun: true` to see the plan first), behind a margin guard that skips a listing whose price minus the ad fee
 * falls below its break-even floor. Rules (`createRule` …) do the same daily on their own. The per-marketplace
 * campaign verbs (create a campaign, set one rate) are `client.listingAds`.
 */
import type { HttpClient, IdempotencyOpts, StoreOpts } from './_shared.js';
import type { PlatformAdProgramKind, PlatformListingAdStatus } from './listing-ads.js';

export type MarketplaceAdsPlatformState = 'ready' | 'not_connected' | 'needs_capture' | 'not_supported' | 'error';

export interface MarketplaceAdCampaignRow {
  kind: 'campaign';
  platform: string;
  id: string;
  name: string;
  program: PlatformAdProgramKind;
  programLabel: string;
  fundingModel: string;
  status: string;
  ratePct: number | null;
  dailyBudgetCents: number | null;
  startsAt: string | null;
  endsAt: string | null;
  syncedAt: string;
  listingsEnrolled: number;
  salesWhilePromoted: number;
  salesWhilePromotedCents: number;
  /** Cost-per-sale programs only; null where the marketplace bills per click or per boost. */
  estAdFeesCents: number | null;
  verbs: Record<string, 'wired' | 'needs_har' | 'unsupported'>;
}

export interface MarketplaceAdPlatformRow {
  kind: 'platform';
  platform: string;
  state: Exclude<MarketplaceAdsPlatformState, 'ready'>;
  programs: string[];
  uxPath: string | null;
  note: string | null;
}

export type MarketplaceAdsRow = MarketplaceAdCampaignRow | MarketplaceAdPlatformRow;

export interface MarketplaceAdsListParams {
  q?: string;
  platform?: string;
  status?: 'running' | 'paused' | 'ended' | 'other';
  sort?: 'platform' | 'name' | 'sales' | 'listings';
  /** The window for sales while promoted (default 30). */
  days?: number;
  /** Ask each marketplace now instead of the 15-minute cache. */
  refresh?: boolean;
  page?: number;
  pageSize?: number;
}

export interface MarketplaceCampaignListing {
  platformListingId: string;
  listingId: string;
  title: string | null;
  thumbnail: string | null;
  priceCents: number | null;
  status: PlatformListingAdStatus;
  ratePct: number | null;
  error: string | null;
  enrolledByRuleId: string | null;
  lastSyncedAt: string | null;
}

export interface MarketplaceCandidate {
  platformListingId: string;
  listingId: string;
  title: string | null;
  thumbnail: string | null;
  priceCents: number | null;
  otherCampaignId: string | null;
}

export interface MarketplaceEnrolInput {
  /** Crossly platform-listing ids on that marketplace. */
  add?: string[];
  remove?: string[];
  ratePct?: number;
  /** Default true. */
  marginGuard?: boolean;
  lowerRateToMargin?: boolean;
  dryRun?: boolean;
}

export interface MarketplaceEnrolPlanItem {
  platformListingId: string;
  listingId: string;
  title: string | null;
  change: 'create' | 'edit' | 'remove' | 'unchanged' | 'skip';
  fromRatePct: number | null;
  ratePct: number | null;
  priceCents: number | null;
  adFeeCents: number;
  lowered?: boolean;
  reason?: 'below_floor' | 'other_campaign' | 'not_supported' | 'no_price';
  maxRatePct?: number | null;
  floorCents?: number | null;
}

export interface MarketplaceEnrolResult {
  dryRun: boolean;
  plan: MarketplaceEnrolPlanItem[];
  counts: Record<MarketplaceEnrolPlanItem['change'], number>;
  outcomes: Array<{ platformListingId: string; change: 'create' | 'edit' | 'remove'; ok: boolean; status?: string; error?: string }>;
  failed: number;
}

export interface MarketplaceAdRuleFilters {
  minDaysListed?: number;
  category?: string;
  priceMinCents?: number;
  priceMaxCents?: number;
  labels?: string[];
}

export interface MarketplaceAdRule {
  id: string;
  name: string;
  platform: string;
  campaignId: string;
  campaignName: string | null;
  filters: MarketplaceAdRuleFilters;
  ratePct: number | null;
  maxRateByMargin: boolean;
  enabled: boolean;
  lastRunAt: string | null;
  lastRunSummary: { matched: number; enrolled: number; removed: number; skippedMargin: number; failed: number; error?: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateMarketplaceAdRule {
  name: string;
  platform: string;
  campaignId: string;
  filters?: MarketplaceAdRuleFilters;
  ratePct?: number | null;
  maxRateByMargin?: boolean;
  enabled?: boolean;
}

export type UpdateMarketplaceAdRule = Partial<Omit<CreateMarketplaceAdRule, 'platform'>>;

export interface MarketplaceAdRuleRun {
  dryRun: boolean;
  summary: NonNullable<MarketplaceAdRule['lastRunSummary']>;
  plan: MarketplaceEnrolPlanItem[];
}

interface Paged<T> {
  data: T[];
  pagination?: { page: number; limit: number; total?: number; totalPages?: number };
  meta?: Record<string, unknown>;
}

const enc = encodeURIComponent;
const campaignPath = (platform: string, campaignId: string) => `/v1/marketplace-ads/${enc(platform)}/campaigns/${enc(campaignId)}`;

export class MarketplaceAdsResource {
  constructor(private http: HttpClient) {}

  /** Every marketplace campaign in one list, plus a row per marketplace Crossly cannot manage yet. */
  list(params: MarketplaceAdsListParams = {}) {
    const { refresh, ...rest } = params;
    return this.http.request<Paged<MarketplaceAdsRow>>({
      method: 'GET',
      path: '/v1/marketplace-ads',
      query: { ...rest, ...(refresh ? { refresh: 'true' } : {}) },
    });
  }

  campaign(platform: string, campaignId: string) {
    return this.http.request<{ data: MarketplaceAdCampaignRow }>({ method: 'GET', path: campaignPath(platform, campaignId) });
  }

  campaignListings(platform: string, campaignId: string, params: { q?: string; status?: PlatformListingAdStatus; page?: number; pageSize?: number } = {}) {
    return this.http.request<Paged<MarketplaceCampaignListing>>({ method: 'GET', path: `${campaignPath(platform, campaignId)}/listings`, query: params });
  }

  candidates(platform: string, campaignId: string, params: { q?: string; page?: number; pageSize?: number } = {}) {
    return this.http.request<Paged<MarketplaceCandidate>>({ method: 'GET', path: `${campaignPath(platform, campaignId)}/candidates`, query: params });
  }

  /** Add and remove listings as one change; `dryRun: true` returns the plan and changes nothing. */
  enrol(platform: string, campaignId: string, body: MarketplaceEnrolInput) {
    return this.http.request<{ data: MarketplaceEnrolResult }>({ method: 'POST', path: `${campaignPath(platform, campaignId)}/enrol`, body });
  }

  listRules(opts: StoreOpts = {}) {
    return this.http.request<Paged<MarketplaceAdRule>>({ method: 'GET', path: '/v1/marketplace-ads/rules', storefrontId: opts.storefrontId });
  }

  getRule(id: string, opts: StoreOpts = {}) {
    return this.http.request<{ data: MarketplaceAdRule }>({ method: 'GET', path: `/v1/marketplace-ads/rules/${enc(id)}`, storefrontId: opts.storefrontId });
  }

  createRule(body: CreateMarketplaceAdRule, opts: IdempotencyOpts & StoreOpts = {}) {
    return this.http.request<{ data: MarketplaceAdRule }>({
      method: 'POST',
      path: '/v1/marketplace-ads/rules',
      body,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  updateRule(id: string, body: UpdateMarketplaceAdRule, opts: StoreOpts = {}) {
    return this.http.request<{ data: MarketplaceAdRule }>({ method: 'PATCH', path: `/v1/marketplace-ads/rules/${enc(id)}`, body, storefrontId: opts.storefrontId });
  }

  deleteRule(id: string, opts: StoreOpts = {}) {
    return this.http.request<{ data: { id: string; deleted: boolean } }>({ method: 'DELETE', path: `/v1/marketplace-ads/rules/${enc(id)}`, storefrontId: opts.storefrontId });
  }

  /** Run a rule now; `dryRun: true` previews what it would enrol, remove and skip. */
  runRule(id: string, body: { dryRun?: boolean } = {}, opts: StoreOpts = {}) {
    return this.http.request<{ data: MarketplaceAdRuleRun }>({ method: 'POST', path: `/v1/marketplace-ads/rules/${enc(id)}/run`, body, storefrontId: opts.storefrontId });
  }
}
