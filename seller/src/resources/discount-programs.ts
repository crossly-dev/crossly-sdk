import type { HttpClient } from './_shared.js';
import type {
  CreateAutomaticDiscountPreviewResponse,
  CreateAutomaticDiscountResponse,
  CreateDiscountCodeGenerateResponse,
  CreateDiscountCodePauseAllResponse,
  CreateLoyaltyProgramInviteResponse,
  CreateLoyaltyProgramMemberPointResponse,
  CreateLoyaltyProgramMemberPointResponseData,
  CreateLoyaltyTierResponse,
  GetLoyaltyProgramMemberResponse,
  ListAutomaticDiscountsItem,
  ListAutomaticDiscountsResponse,
  ListLoyaltyProgramMemberPointsItem,
  ListLoyaltyProgramMemberPointsResponse,
  ListLoyaltyProgramMembersResponse,
  UpdateLoyaltyProgramResponse,
} from '../generated/api-types.js';
/** A JSON object row. Named so a request's type argument holds no nested `<…>` (api v1-parity scans the source text). */
type Row = Record<string, unknown>;

/**
 * Discount codes with every control, automatic discounts and the typed loyalty program (docs/TRADE-PLATFORM.md §D).
 * Rules and perks follow the shapes in @crosslister/shared/discounts (DiscountCodeRulesZ, AutoDiscountInputZ,
 * LoyaltyProgramZ, LoyaltyTierZ with LoyaltyPerkZ); they are typed loosely here so the SDK stays dependency-free.
 */
export type DiscountCodeKind = 'percent' | 'fixed' | 'free_shipping' | 'bxgy' | 'spend_tiers' | 'fixed_price_set';
export type DiscountCodeStatus = 'active' | 'scheduled' | 'paused' | 'expired' | 'exhausted' | 'archived';
export interface DiscountCode {
  id: string;
  code: string;
  name: string | null;
  kind: DiscountCodeKind;
  status: DiscountCodeStatus;
  rules: Record<string, unknown>;
  usage: { usesTotal: number; givenCents: number; buyers: number };
  generatedCount: number;
  createdAt: string;
  updatedAt: string;
}
export interface DiscountCodeInput { code: string; name?: string | null; kind: DiscountCodeKind; rules?: Record<string, unknown> }
export interface DiscountRedemption { id: string; code: string; orderId: string | null; buyer: string; country: string | null; region: string | null; channel: string; subtotalCents: number; discountCents: number; refunded: boolean; createdAt: string }
export interface AutomaticDiscountInput { name: string; kind: 'quantity' | 'mix'; tiers: Array<{ minQty: number; percentBps: number }>; appliesTo?: Record<string, unknown>; exclusions?: Record<string, unknown>; channels?: string[]; schedule?: Record<string, unknown>; stacking?: Record<string, unknown>; active?: boolean }
export type AutomaticDiscount = ListAutomaticDiscountsItem;

/** Discount codes. Reading needs `listings:read`; writing `listings:write`. */
export class DiscountCodesResource {
  constructor(private http: HttpClient) {}
  list(opts: { archived?: boolean } = {}) { return this.http.request<{ data: DiscountCode[] }>({ method: 'GET', path: '/v1/discount-codes', query: opts.archived ? { archived: 'true' } : undefined }); }
  get(id: string) { return this.http.request<{ data: DiscountCode }>({ method: 'GET', path: `/v1/discount-codes/${encodeURIComponent(id)}` }); }
  create(input: DiscountCodeInput) { return this.http.request<{ data: DiscountCode }>({ method: 'POST', path: '/v1/discount-codes', body: input }); }
  update(id: string, patch: Partial<DiscountCodeInput>) { return this.http.request<{ data: DiscountCode }>({ method: 'PATCH', path: `/v1/discount-codes/${encodeURIComponent(id)}`, body: patch }); }
  setStatus(id: string, status: 'active' | 'paused' | 'archived') { return this.http.request<{ data: DiscountCode }>({ method: 'POST', path: `/v1/discount-codes/${encodeURIComponent(id)}/status`, body: { status } }); }
  /** Pause every active code of the store (true), or resume every paused one (false). Archived codes are left alone. */
  pauseAll(paused: boolean) { return this.http.request<CreateDiscountCodePauseAllResponse>({ method: 'POST', path: '/v1/discount-codes/pause-all', body: { paused } }); }
  generate(id: string, input: { count: number; prefix: string; length: number }) { return this.http.request<CreateDiscountCodeGenerateResponse>({ method: 'POST', path: `/v1/discount-codes/${encodeURIComponent(id)}/generate`, body: input }); }
  /** The share link that pre-applies the code, and its QR (PNG data URL). `listings:read`. */
  share(id: string) { return this.http.request<{ data: { code: string; url: string; storeSlug: string | null; qrDataUrl: string } }>({ method: 'GET', path: `/v1/discount-codes/${encodeURIComponent(id)}/share` }); }
  redemptions(id: string, opts: { limit?: number; offset?: number } = {}) { return this.http.request<{ data: DiscountRedemption[] }>({ method: 'GET', path: `/v1/discount-codes/${encodeURIComponent(id)}/redemptions`, query: opts }); }
}

/** Automatic discounts (buy more, save more). Reading needs `listings:read`; writing `listings:write`. */
export class AutomaticDiscountsResource {
  constructor(private http: HttpClient) {}
  list() { return this.http.request<ListAutomaticDiscountsResponse>({ method: 'GET', path: '/v1/automatic-discounts' }); }
  create(input: AutomaticDiscountInput) { return this.http.request<CreateAutomaticDiscountResponse>({ method: 'POST', path: '/v1/automatic-discounts', body: input }); }
  replace(id: string, input: AutomaticDiscountInput) { return this.http.request<CreateAutomaticDiscountResponse>({ method: 'PUT', path: `/v1/automatic-discounts/${encodeURIComponent(id)}`, body: input }); }
  delete(id: string) { return this.http.request<{ data: { ok: true } }>({ method: 'DELETE', path: `/v1/automatic-discounts/${encodeURIComponent(id)}` }); }
  preview(input: { cart: Array<{ platformListingId: string; quantity: number; unitPriceCents?: number }>; draft?: AutomaticDiscountInput }) { return this.http.request<CreateAutomaticDiscountPreviewResponse>({ method: 'POST', path: '/v1/automatic-discounts/preview', body: input }); }
}

export type PromoRuleKind = 'tiered_bundle' | 'bogo' | 'free_gift' | 'spend_threshold' | 'free_shipping_threshold';
export type PromoRuleStatus = 'active' | 'paused' | 'archived';
/** A store promo rule. Shapes follow PromoRuleInputZ in @crosslister/shared/pricing/promo-rules-schema; money in cents, percents in basis points. */
export interface PromoRuleInput {
  name: string;
  kind: PromoRuleKind;
  /** { minItems?, minSubtotalCents?, eligible?: item scope } */
  conditions?: Record<string, unknown>;
  /** { pctBps? | amountCents? | freeListingId? | cheapestFreeQty? | shippingFree? | tiers?: [{ minItems, pctBps }] } */
  reward: Record<string, unknown>;
  startsAt?: string | null;
  endsAt?: string | null;
  /** Combines with your other stackable rules and with discount codes. */
  stackable?: boolean;
  priority?: number;
  status?: PromoRuleStatus;
}
export interface PromoRule extends Required<Omit<PromoRuleInput, 'conditions'>> {
  id: string;
  conditions: Record<string, unknown>;
  storefrontId: string | null;
  source: string | null;
  createdAt: string;
  updatedAt: string;
}
export interface PromoExplanation { ruleId: string; name: string; kind: PromoRuleKind; cents: number; text: string; short?: { items?: number; cents?: number } }
export interface PromoPreview {
  subtotalCents: number;
  discountCents: number;
  totalCents: number;
  freeShipping: boolean;
  lines: Array<{ platformListingId: string; title: string; quantity: number; unitPriceCents: number; discountCents: number }>;
  applied: PromoExplanation[];
  missed: PromoExplanation[];
}

/** Store promo rules: tiered bundles, BOGO, free gifts, spend thresholds, free shipping over. Reading needs `listings:read`; writing `listings:write`. */
export class PromoRulesResource {
  constructor(private http: HttpClient) {}
  list(opts: { archived?: boolean } = {}) { return this.http.request<{ data: PromoRule[] }>({ method: 'GET', path: '/v1/promo-rules', query: opts.archived ? { archived: 'true' } : undefined }); }
  get(id: string) { return this.http.request<{ data: PromoRule }>({ method: 'GET', path: `/v1/promo-rules/${encodeURIComponent(id)}` }); }
  create(input: PromoRuleInput) { return this.http.request<{ data: PromoRule }>({ method: 'POST', path: '/v1/promo-rules', body: input }); }
  replace(id: string, input: PromoRuleInput) { return this.http.request<{ data: PromoRule }>({ method: 'PUT', path: `/v1/promo-rules/${encodeURIComponent(id)}`, body: input }); }
  setStatus(id: string, status: PromoRuleStatus) { return this.http.request<{ data: PromoRule }>({ method: 'POST', path: `/v1/promo-rules/${encodeURIComponent(id)}/status`, body: { status } }); }
  delete(id: string) { return this.http.request<{ data: { ok: true } }>({ method: 'DELETE', path: `/v1/promo-rules/${encodeURIComponent(id)}` }); }
  /** A hypothetical cart of your listings against your rules, or one unsaved draft. */
  preview(input: { cart: Array<{ platformListingId: string; quantity: number; unitPriceCents?: number }>; draft?: PromoRuleInput }) { return this.http.request<{ data: PromoPreview }>({ method: 'POST', path: '/v1/promo-rules/preview', body: input }); }
}

/** The typed loyalty program. Reading needs `customers:read`; writing `customers:write`. */
export class LoyaltyProgramResource {
  constructor(private http: HttpClient) {}
  get() { return this.http.request<{ data: Row | null }>({ method: 'GET', path: '/v1/loyalty/program' }); }
  save(input: Record<string, unknown>) { return this.http.request<UpdateLoyaltyProgramResponse>({ method: 'PUT', path: '/v1/loyalty/program', body: input }); }
  addTier(input: Record<string, unknown>) { return this.http.request<CreateLoyaltyTierResponse>({ method: 'POST', path: '/v1/loyalty/tiers', body: input }); }
  replaceTier(id: string, input: Record<string, unknown>) { return this.http.request<CreateLoyaltyTierResponse>({ method: 'PUT', path: `/v1/loyalty/tiers/${encodeURIComponent(id)}`, body: input }); }
  deleteTier(id: string) { return this.http.request<{ data: { ok: true } }>({ method: 'DELETE', path: `/v1/loyalty/tiers/${encodeURIComponent(id)}` }); }
  members(query: { q?: string; tierId?: string; status?: string; sort?: string; limit?: number; offset?: number } = {}) { return this.http.request<ListLoyaltyProgramMembersResponse>({ method: 'GET', path: '/v1/loyalty/program/members', query }); }
  member(id: string) { return this.http.request<GetLoyaltyProgramMemberResponse>({ method: 'GET', path: `/v1/loyalty/program/members/${encodeURIComponent(id)}` }); }
  overrideTier(id: string, input: { tierId: string | null; reason?: string | null }) { return this.http.request<GetLoyaltyProgramMemberResponse>({ method: 'POST', path: `/v1/loyalty/program/members/${encodeURIComponent(id)}/override`, body: input }); }
  /** Crossly buyers who bought from you and are not members yet (`q` searches by name). `customers:read`. */
  inviteCandidates(query: { q?: string; limit?: number } = {}) { return this.http.request<{ data: Array<{ buyerUserId: string; name: string; orders: number; spendCents: number; lastPurchaseAt: string | null }> }>({ method: 'GET', path: '/v1/loyalty/program/invite-candidates', query }); }
  /** Invite buyers by user id (join mode `invite` admits only them); `invited` counts the new ones. `customers:write`. */
  invite(buyerUserIds: string[]) { return this.http.request<CreateLoyaltyProgramInviteResponse>({ method: 'POST', path: '/v1/loyalty/program/invite', body: { buyerUserIds } }); }
  /** A member's points history (purchases, hunts, check-ins, photo reviews, group buys, grants, redeems). `customers:read`. */
  memberPoints(id: string) { return this.http.request<ListLoyaltyProgramMemberPointsResponse>({ method: 'GET', path: `/v1/loyalty/program/members/${encodeURIComponent(id)}/points` }); }
  /** Give a member points by hand; the idempotency key (required) makes a retry award once. `customers:write`. */
  grantPoints(id: string, points: number, idempotencyKey: string) { return this.http.request<CreateLoyaltyProgramMemberPointResponse>({ method: 'POST', path: `/v1/loyalty/program/members/${encodeURIComponent(id)}/points`, body: { points }, idempotencyKey }); }
  /** The rewards shelf with redeemed counts and stock left. `customers:read`. */
  rewards() { return this.http.request<{ data: LoyaltyRewardRow[] }>({ method: 'GET', path: '/v1/loyalty/rewards' }); }
  /** Replace the whole rewards shelf. `customers:write`. */
  saveRewards(rewards: LoyaltyRewardInput[]) { return this.http.request<{ data: LoyaltyRewardRow[] }>({ method: 'PUT', path: '/v1/loyalty/rewards', body: { rewards } }); }
  /** Add a reward, or replace the one with this id. `customers:write`. */
  saveReward(rewardId: string, reward: Omit<LoyaltyRewardInput, 'id'>) { return this.http.request<{ data: LoyaltyRewardRow }>({ method: 'PUT', path: `/v1/loyalty/rewards/${encodeURIComponent(rewardId)}`, body: reward }); }
  deleteReward(rewardId: string) { return this.http.request<{ data: { ok: true } }>({ method: 'DELETE', path: `/v1/loyalty/rewards/${encodeURIComponent(rewardId)}` }); }
}

/** One points movement (E2/E3). */
export type LoyaltyPointsRow = ListLoyaltyProgramMemberPointsItem;
export type LoyaltyPointsAward = CreateLoyaltyProgramMemberPointResponseData;
/** A reward on the shelf: a typed perk (`perk.type` + its fields) bought with points. */
export interface LoyaltyRewardInput { id: string; perk: Record<string, unknown> & { id: string; type: string }; pointsCost: number; perMemberLimit?: number | null; stock?: number | null; active?: boolean }
export interface LoyaltyRewardRow extends Required<LoyaltyRewardInput> { redeemed: number; left: number | null }

/** A store gift card as the api lists it (never the code). */
export interface StoreGiftCard {
  id: string;
  source: 'purchase' | 'manual' | 'giveaway';
  status: 'pending_payment' | 'payment_failed' | 'active' | 'redeemed' | 'void' | 'expired';
  amountCents: number;
  currency: string;
  maskedCode: string;
  purchaserEmail: string | null;
  recipientEmail: string | null;
  recipientName: string | null;
  deliverAt: string;
  deliveredAt: string | null;
  redeemedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
}
export interface StoreGiftCardSummary { soldCount: number; soldCents: number; issuedCount: number; issuedCents: number; redeemedCount: number; redeemedCents: number; outstandingCents: number }
export interface StoreGiftCardSettings { enabled: boolean; presetsCents: number[]; allowCustom: boolean; minCents: number; maxCents: number; expiryMonths: 60 | 84 | 120 | null; headline: string }
export interface StoreGiftCardIssueInput { amountCents: number; recipientEmail: string; recipientName?: string | null; message?: string | null; deliverAt?: string | null }
type StoreGiftCardList = { data: StoreGiftCard[]; meta: { summary: StoreGiftCardSummary } };

/**
 * The store's own gift cards (sold on its site, issued, live prizes); they redeem to credit at the store.
 * Reading needs `listings:read`; writing `listings:write`. `storefrontId` picks the store (default store when omitted).
 */
export class StoreGiftCardsResource {
  constructor(private http: HttpClient) {}
  list(opts: { storefrontId?: string } = {}) { return this.http.request<StoreGiftCardList>({ method: 'GET', path: '/v1/discounts/gift-cards', storefrontId: opts.storefrontId }); }
  /** Issue a card (no payment): emailed to the recipient, now or at `deliverAt`. */
  issue(input: StoreGiftCardIssueInput, opts: { storefrontId?: string } = {}) { return this.http.request<{ data: StoreGiftCard }>({ method: 'POST', path: '/v1/discounts/gift-cards', body: input, storefrontId: opts.storefrontId }); }
  settings(opts: { storefrontId?: string } = {}) { return this.http.request<{ data: StoreGiftCardSettings }>({ method: 'GET', path: '/v1/discounts/gift-cards/settings', storefrontId: opts.storefrontId }); }
  updateSettings(patch: Partial<StoreGiftCardSettings>, opts: { storefrontId?: string } = {}) { return this.http.request<{ data: StoreGiftCardSettings }>({ method: 'PUT', path: '/v1/discounts/gift-cards/settings', body: patch, storefrontId: opts.storefrontId }); }
  void(id: string, opts: { storefrontId?: string } = {}) { return this.http.request<{ data: StoreGiftCard }>({ method: 'POST', path: `/v1/discounts/gift-cards/${encodeURIComponent(id)}/void`, storefrontId: opts.storefrontId }); }
  /** Re-send with a NEW code; the old one stops working. */
  resend(id: string, opts: { storefrontId?: string } = {}) { return this.http.request<{ data: StoreGiftCard }>({ method: 'POST', path: `/v1/discounts/gift-cards/${encodeURIComponent(id)}/resend`, storefrontId: opts.storefrontId }); }
}
