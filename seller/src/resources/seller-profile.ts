import type { HttpClient, IdempotencyOpts, JsonObject } from './_shared.js';
import type {
  CreateProfileMilestoneCelebrateRequest,
  CreateProfileShareCardResponse,
  CreateProfileShareCardResponseData,
  GetSellerProfileResponse,
} from '../generated/api-types.js';

/**
 * Seller profile types (the shapes of @crosslister/shared seller-profile, restated here because the SDK is
 * published standalone). Money is USD cents, rates bps, durations days.
 */
export type ProfileStatDisplay = 'exact' | 'rounded' | 'tier';
/** '7d' | '30d' | '90d' | '6mo' | '12mo' | 'ytd' | 'all' | a custom range `cYYYYMMDD-YYYYMMDD` (seller time zone). */
export type ProfileTimeframe = '7d' | '30d' | '90d' | '6mo' | '12mo' | 'ytd' | 'all' | `c${string}-${string}`;
export type ProfileStatKey =
  | 'gmv'
  | 'items_sold'
  | 'orders'
  | 'avg_sale_price'
  | 'best_sale'
  | 'best_month'
  | 'sell_through_rate'
  | 'median_days_to_sale'
  | 'repeat_buyers'
  | 'repeat_buyer_rate'
  | 'rating'
  | 'feedback_count'
  | 'top_categories'
  | 'top_brands'
  | 'platform_split'
  | 'marketplaces'
  | 'sales_streak_current'
  | 'sales_streak_longest'
  | 'active_listings'
  | 'vault_value'
  | 'vault_items'
  | 'graded_items'
  | 'wholesale_gmv'
  | 'countries_shipped'
  | 'followers'
  | 'response_time'
  | 'net_profit'
  | 'member_since'
  | 'years_selling';

export interface ProfileStatValue {
  key: ProfileStatKey;
  timeframe: ProfileTimeframe;
  range: { from: string; to: string; tz: string };
  display: { mode: ProfileStatDisplay; text: string; band: { min: number; max: number | null } | null };
  /** Owner view: always the exact number. */
  value: number | null;
  items?: { label: string; share: number; value?: number }[];
  series?: { t: string; v: number }[];
  detail?: { title?: string; imageUrl?: string; platform?: string; date?: string };
  /** Backed only by marketplace-reported or Crossly-checkout sales. */
  verified: boolean;
  basis: 'verified' | 'all';
  coverage: { rows: number; verifiedShare: number };
  asOf: string;
}

/** The profile document: theme, hero, ordered sections, socials, sources, share card, SEO, privacy. */
export type ProfileDocument = JsonObject & { version: 1 };

export interface SellerProfileState {
  handle: string | null;
  /** What crossly.net/seller/<handle> shows; null until first published. */
  document: ProfileDocument | null;
  draft: ProfileDocument;
  publishedAt: string | null;
  draftUpdatedAt: string;
  hasUnpublishedChanges: boolean;
}

export interface ProfileSourceOption {
  ownerUserId: string;
  ownerHandle: string | null;
  role: 'self' | 'team';
  stores: { id: string; name: string; slug: string; isPublic: boolean }[];
  connections: { id: string; platform: string; username: string | null; active: boolean }[];
}

export interface ProfileShareCardInput {
  kind: 'profile' | 'stat' | 'milestone';
  /** stat: key + timeframe; milestone: key. */
  ref?: { key: string; timeframe?: ProfileTimeframe };
  /** A complete card design for this one card (template, stats, background, accent, showVerified, showPlatforms,
   *  showTimeframe, headline); the saved profile is unchanged. Omitted = the profile's saved design. */
  settings?: JsonObject;
}

export type ProfileShareCard = CreateProfileShareCardResponseData;

export interface ProfileStatsQuery {
  keys: ProfileStatKey[] | string;
  timeframe?: ProfileTimeframe;
  display?: ProfileStatDisplay;
  basis?: 'verified' | 'all';
}

// One alias per response (no nested generics in a request call: api v1-parity.test.ts reads the calls as text).
export type SellerProfileResponse = { data: SellerProfileState };
export type SellerProfileDraftResponse = { data: Pick<SellerProfileState, 'handle' | 'draft' | 'draftUpdatedAt' | 'hasUnpublishedChanges'> };
export type SellerProfilePublishResponse = { data: Pick<SellerProfileState, 'handle' | 'document' | 'publishedAt'> };
export type ProfileSourcesResponse = { data: ProfileSourceOption[] };
export type ProfileStatsResponse = { data: ProfileStatValue[] };
export type ProfileMilestonesResponse = { data: JsonObject };
export type ProfileShareCardResponse = CreateProfileShareCardResponse;
export type PublicSellerProfileResponse = GetSellerProfileResponse;
export type MilestoneCelebrationResponse = { data: MilestoneCelebration };

/** Celebrate an earned milestone with a storefront code (defaults: 10% off for 48 hours, a milestone banner). */
export type MilestoneCelebrateInput = CreateProfileMilestoneCelebrateRequest;

export interface MilestoneCelebration {
  milestone: string;
  codeId: string;
  code: string;
  percentOff: number;
  endsAt: string | null;
  bannerText: string;
  /** True when an earlier call already made this milestone's code (it is returned, not made again). */
  existing: boolean;
}

/**
 * The seller profile (`profile:read` / `profile:write`): the person's public page at crossly.net/seller/<handle>,
 * its stats (owner view: exact values), milestones and share cards. Edit the draft, then publish; nothing public
 * changes before publish. The profile is the person's own, never a store's: a teammate's token edits the
 * teammate's profile.
 */
export class SellerProfileResource {
  constructor(private readonly http: HttpClient) {}

  /** Handle, published document, draft and whether the draft has unpublished changes. */
  get() {
    return this.http.request<SellerProfileResponse>({ method: 'GET', path: '/v1/profile' });
  }

  /** Replace the draft with a whole document (read it with get(), change it, send it back). */
  saveDraft(document: ProfileDocument) {
    return this.http.request<SellerProfileDraftResponse>({ method: 'PUT', path: '/v1/profile/document', body: { document } });
  }

  /** Publish the draft to the public page; a version is kept. */
  publish(body: { label?: string } = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<SellerProfilePublishResponse>({
      method: 'POST',
      path: '/v1/profile/publish',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Accounts, stores and marketplace connections the profile may showcase. */
  sources() {
    return this.http.request<ProfileSourcesResponse>({ method: 'GET', path: '/v1/profile/sources' });
  }

  /** Stats in the owner view (exact values, coverage). */
  stats(query: ProfileStatsQuery) {
    const keys = Array.isArray(query.keys) ? query.keys.join(',') : query.keys;
    return this.http.request<ProfileStatsResponse>({
      method: 'GET',
      path: '/v1/profile/stats',
      query: { keys, timeframe: query.timeframe, display: query.display, basis: query.basis },
    });
  }

  /** Earned milestones and progress to the next. */
  milestones() {
    return this.http.request<ProfileMilestonesResponse>({ method: 'GET', path: '/v1/profile/milestones' });
  }

  /** Make a share card: { pageUrl, imageUrl, discordText }. A stat you do not show is a 404. */
  createShareCard(body: ProfileShareCardInput, opts: IdempotencyOpts = {}) {
    return this.http.request<ProfileShareCardResponse>({
      method: 'POST',
      path: '/v1/profile/share-cards',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Celebrate an earned milestone: one percent-off code with a storefront banner per milestone (a repeat returns it). */
  celebrateMilestone(key: string, body: MilestoneCelebrateInput = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<MilestoneCelebrationResponse>({
      method: 'POST',
      path: `/v1/profile/milestones/${encodeURIComponent(key)}/celebrate`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Any seller's public profile, as the public page draws it (rounded/tier stats carry no exact value). */
  publicProfile(handle: string) {
    return this.http.request<PublicSellerProfileResponse>({
      method: 'GET',
      path: `/v1/sellers/${encodeURIComponent(handle)}/profile`,
    });
  }
}
