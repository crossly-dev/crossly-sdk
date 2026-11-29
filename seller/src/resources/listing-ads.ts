/**
 * Marketplace ads — `/api/v1/listing-ads/*` (PAT scopes `ads:read` / `ads:write`). Promote your listings ON the
 * marketplaces: eBay Promoted Listings (General = a % of the sale; Priority = cost per click with a daily budget),
 * Depop Boost, Poshmark Recurring Boost, and every marketplace the ads registry wires as captures land.
 *
 * `listPlatforms()` is the registry: per marketplace, its programs and fields and whether each verb is `wired`,
 * `needs_har` (Crossly has not captured that call yet: the api answers 501 `recipe_pending_capture`) or
 * `unsupported`. Crossly's own Sponsored Listings and Boost are `client.sponsoredAds`; `listingPromotions` and
 * `bulkAdd` cover both.
 */
import type { HttpClient, IdempotencyOpts } from './_shared.js';
import type {
  CreateListingAdCampaignResponse,
  GetListingAdListingResponse,
  ListListingAdCampaignsResponse,
  ListListingAdPlatformsResponse,
  UpdateListingAdListingRateResponse,
} from '../generated/api-types.js';

export type PlatformAdProgramKind = 'promoted_listing_rate' | 'cpc_campaign' | 'bump' | 'boost';
export type PlatformListingAdStatus = 'pending' | 'live' | 'paused' | 'ended' | 'failed' | 'removed' | 'rejected';

export interface CreatePlatformAdCampaign {
  program: PlatformAdProgramKind;
  name: string;
  /** promoted_listing_rate: the default ad rate, percent of the sale. */
  ratePct?: number;
  /** cpc_campaign: the daily budget. */
  dailyBudgetCents?: number;
  startsAt?: string;
  endsAt?: string;
  /** The program's other fields by key, as `listPlatforms()` describes them. */
  fields?: Record<string, unknown>;
}

export interface UpdatePlatformAdCampaign {
  name?: string;
  dailyBudgetCents?: number;
  /** null clears the end date. */
  endsAt?: string | null;
  status?: 'paused' | 'running' | 'ended';
}

export interface PlatformAdOpResult {
  platformListingId: string;
  ok: boolean;
  status?: PlatformListingAdStatus;
  error?: string | null;
  code?: string | null;
}

const enc = encodeURIComponent;

export class ListingAdsResource {
  constructor(private http: HttpClient) {}

  /** The ads registry for every marketplace, with whether you are connected there. */
  listPlatforms() {
    return this.http.request<ListListingAdPlatformsResponse>({ method: 'GET', path: '/v1/listing-ads/platforms' });
  }

  /** Your campaigns on one marketplace. `refresh` asks the marketplace instead of the 15-minute cache. */
  listCampaigns(platform: string, params: { refresh?: boolean } = {}) {
    return this.http.request<ListListingAdCampaignsResponse>({
      method: 'GET',
      path: `/v1/listing-ads/${enc(platform)}/campaigns`,
      query: params.refresh ? { refresh: 'true' } : {},
    });
  }

  createCampaign(platform: string, body: CreatePlatformAdCampaign, opts: IdempotencyOpts = {}) {
    return this.http.request<CreateListingAdCampaignResponse>({
      method: 'POST',
      path: `/v1/listing-ads/${enc(platform)}/campaigns`,
      body: { fields: {}, ...body },
      idempotencyKey: opts.idempotencyKey,
    });
  }

  updateCampaign(platform: string, campaignId: string, body: UpdatePlatformAdCampaign) {
    return this.http.request<CreateListingAdCampaignResponse>({
      method: 'PATCH',
      path: `/v1/listing-ads/${enc(platform)}/campaigns/${enc(campaignId)}`,
      body,
    });
  }

  /** Promote listings (Crossly platform-listing ids on that marketplace) in a campaign. One result per listing. */
  addListings(platform: string, campaignId: string, body: { platformListingIds: string[]; ratePct?: number }) {
    return this.http.request<{ data: PlatformAdOpResult[] }>({
      method: 'POST',
      path: `/v1/listing-ads/${enc(platform)}/campaigns/${enc(campaignId)}/listings`,
      body,
    });
  }

  removeListings(platform: string, campaignId: string, platformListingIds: string[]) {
    return this.http.request<{ data: PlatformAdOpResult[] }>({
      method: 'POST',
      path: `/v1/listing-ads/${enc(platform)}/campaigns/${enc(campaignId)}/listings/remove`,
      body: { platformListingIds },
    });
  }

  /** One promoted listing's ad rate (percent of the sale). */
  setRate(platform: string, platformListingId: string, ratePct: number) {
    return this.http.request<UpdateListingAdListingRateResponse>({
      method: 'PUT',
      path: `/v1/listing-ads/${enc(platform)}/listings/${enc(platformListingId)}/rate`,
      body: { ratePct },
    });
  }

  /** Every promotion of one listing: Crossly campaigns and Boost, and each marketplace ad. */
  listingPromotions(listingId: string) {
    return this.http.request<GetListingAdListingResponse>({ method: 'GET', path: `/v1/listing-ads/listings/${enc(listingId)}` });
  }

  /** Master listing ids → a campaign on `platform` (a Crossly campaign uuid, or the marketplace's campaign id). */
  bulkAdd(body: { platform: string; campaignId: string; listingIds: string[]; ratePct?: number; bidCents?: number }) {
    return this.http.request<{ data: PlatformAdOpResult[] }>({ method: 'POST', path: '/v1/listing-ads/bulk-add', body });
  }
}
