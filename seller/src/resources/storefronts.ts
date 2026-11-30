import type { HttpClient, IdempotencyOpts } from './_shared.js';
import type { StorefrontSection, StorefrontSectionCreate, StorefrontSectionUpdate, StorefrontTheme, StorefrontSocialLinks } from './storefront.js';
import type { PolicyPreset } from './policy-presets.js';
import type { CreateStorefrontOnboardingSuggestResponse, NameSlug } from '../generated/api-types.js';

// ─── Stores (storefronts ≠ profiles): /v1/storefronts ───────────────────
//
// A seller owns 0..N Crossly Shop stores, each with its own name, slug,
// settings and sections. The person's @handle/profile is never touched here.
// The singular /v1/storefront (StorefrontResource) keeps acting on the
// DEFAULT store.

export type StorefrontStatus = 'draft' | 'live' | 'paused' | 'archived';

/** The listing gate: what a store needs before a NEW Crossly listing can publish into it. */
export type StorefrontRequirement = 'ship_from' | 'shipping_policy' | 'return_policy' | 'payouts';

export interface Storefront {
  id: string;
  ownerUserId: string;
  /** 1-60 chars. Never derived from your profile name. */
  name: string;
  /** 3-40 lowercase letters, numbers, hyphens. The store page is /shop/s/:slug. */
  slug: string;
  status: StorefrontStatus;
  /** Where a Crossly publish with no storefrontId lands. */
  isDefault: boolean;
  /** True while the name is a generated one ("Golden Fox Shop"). */
  nameAuto: boolean;
  onboardedAt: string | null;
  /**
   * The store's currency (ISO 4217): what its inventory values, totals and analytics show in, and what a price sent
   * without a currency is stored in. null = never chosen (your account currency, then your country's, applies).
   */
  currency: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StorefrontCreate {
  name: string;
  /** Derived from the name when omitted. */
  slug?: string;
  /** ISO 4217. Omitted = your account currency, else your country's. */
  currency?: string;
}

export interface StorefrontRequirements {
  ok: boolean;
  missing: StorefrontRequirement[];
  /** Where each missing requirement is fixed in the hub. */
  fix: Record<string, string>;
}

export interface StorefrontOnboardingStep {
  key: 'name' | 'look' | 'shipping_returns' | 'payouts' | 'first_listing' | 'publish';
  done: boolean;
  /** Always true — no step is required. */
  skippable: true;
  path: string;
}

export interface StorefrontOnboarding {
  hasStore: boolean;
  storefront: Storefront | null;
  /** The name/slug a skip (or "+ New store") would use right now. */
  suggestedName: string;
  suggestedSlug: string;
  nameAuto: boolean;
  steps: StorefrontOnboardingStep[];
  requirements: StorefrontRequirements;
  payoutsReady: boolean;
  liveListingCount: number;
  /** `/shop/s/<slug>` once the store is public (live + at least one live listing), else null. */
  publicPath: string | null;
}

export type StorefrontNameSuggestion = NameSlug;

export interface StorefrontSlugAvailability {
  slug: string;
  available: boolean;
  reason: 'reserved' | 'invalid' | 'taken' | null;
}

export interface StorefrontTeamGrant {
  id: string;
  ownerUserId: string;
  memberUserId: string;
  /** null = every store, present and future. */
  storefrontId: string | null;
  scopes: string[];
  revokedAt: string | null;
  createdAt: string;
}

export interface StorefrontTeamGrantInput {
  memberUserId: string;
  /** null = every store, present and future. */
  storefrontId: string | null;
  scopes?: string[];
}

export interface StorefrontTeamRevokeInput {
  memberUserId: string;
  storefrontId: string | null;
}

/** A store's `storefront_settings` row (camelCase) plus the builder's `theme` alias. */
export interface StorefrontSettings {
  storefrontId: string;
  bannerImageUrl: string | null;
  logoImageUrl: string | null;
  tagline: string | null;
  bio: string | null;
  featuredListingIds: string[] | null;
  bundleDiscountBps: number;
  shipFromCity: string | null;
  shipFromState: string | null;
  shipFromZip: string | null;
  shipFromCountry: string | null;
  /** @deprecated A policy-preset field now (1119): resolved through the store's presets — use `getPolicies` / `setPolicies` and the preset fields. Kept as an alias for one release. */
  offersFreeShipping: boolean;
  acceptsCustomOrders: boolean;
  /** @deprecated A policy-preset field now (1119): resolved through the store's presets — use `getPolicies` / `setPolicies` and the preset fields. Kept as an alias for one release. */
  localCourierEnabled: boolean;
  /** @deprecated A policy-preset field now (1119): resolved through the store's presets — use `getPolicies` / `setPolicies` and the preset fields. Kept as an alias for one release. */
  freeShippingThresholdCents: number | null;
  /** @deprecated A policy-preset field now (1119): resolved through the store's presets — use `getPolicies` / `setPolicies` and the preset fields. Kept as an alias for one release. */
  offersLocalPickup: boolean;
  customDomain: string | null;
  customDomainVerifiedAt: string | null;
  customThemeJson: StorefrontTheme | null;
  theme: StorefrontTheme | null;
  seoTitle: string | null;
  seoDescription: string | null;
  socialLinks: StorefrontSocialLinks | null;
  published: boolean;
  publishedAt: string | null;
  autoShareHours: number | null;
  lastSharedAt: string | null;
  returnName: string | null;
  returnStreet1: string | null;
  returnStreet2: string | null;
  returnCity: string | null;
  returnState: string | null;
  returnZip: string | null;
  returnCountry: string | null;
  returnPolicy: Record<string, unknown> | null;
  shippingPolicy: Record<string, unknown> | null;
  paymentPolicy: Record<string, unknown> | null;
  /** The ship-from address (from your address book) this store follows; null = a location set for this store alone. */
  shipFromAddressId: string | null;
  /** The address-book entry returns go to; null = the return* fields as typed. */
  returnAddressId: string | null;
  /** @deprecated A policy-preset field now (1119): resolved through the store's presets — use `getPolicies` / `setPolicies` and the preset fields. Kept as an alias for one release. */
  acceptsLayaway: boolean;
  /** This store sells at your own lower price for the same item elsewhere (own-price match). */
  matchOwnPrices: boolean;
  /** @deprecated A policy-preset field now (1119): resolved through the store's presets — use `getPolicies` / `setPolicies` and the preset fields. Kept as an alias for one release. */
  sellerProtections: string[];
  /** @deprecated A policy-preset field now (1119): resolved through the store's presets — use `getPolicies` / `setPolicies` and the preset fields. Kept as an alias for one release. */
  requestArrivalCondition: boolean;
  /** @deprecated A policy-preset field now (1119): resolved through the store's presets — use `getPolicies` / `setPolicies` and the preset fields. Kept as an alias for one release. */
  arrivalConditionWindowHours: number;
  updatedAt: string;
  /** One line per policy kind as buyers see it, and whether the body is incomplete. */
  policySummary?: Record<'return' | 'shipping' | 'payment', { summary: string; incomplete: boolean }>;
  /** Per kind: the store's own policy copy ('own') or your shared default policies ('shared'). */
  policySource?: Record<'return' | 'shipping' | 'payment', 'own' | 'shared'>;
  /** Some kind comes from the store's own copy — `useSharedPolicies` switches it to your defaults. */
  usesOwnPolicy?: boolean;
  /** The store's own presets (1119) and what each kind resolves to. Same as `getPolicies`. */
  storePolicies?: StorePolicies;
}

/** Where a resolved policy came from, most specific first. */
export type StorePolicyLevel = 'override' | 'listing' | 'store' | 'seller_default' | 'legacy' | 'default';

export interface StorePolicyKind {
  /** The preset this store picked; null = your default preset. */
  presetId: string | null;
  resolvedPresetId: string | null;
  resolvedPresetName: string | null;
  level: StorePolicyLevel;
  body: Record<string, unknown> | null;
}

export interface StorePolicies {
  shipping: StorePolicyKind;
  return: StorePolicyKind;
  payment: StorePolicyKind;
}

/** Omitted = unchanged; null = use your default preset. */
export interface StorePoliciesUpdate {
  shippingPresetId?: string | null;
  returnPresetId?: string | null;
  paymentPresetId?: string | null;
}

/** Omitted = unchanged, null = cleared. Policies replace wholesale. */
export interface StorefrontSettingsUpdate {
  /** The store's presets (see `setPolicies`). */
  shippingPresetId?: string | null;
  returnPresetId?: string | null;
  paymentPresetId?: string | null;
  bannerImageUrl?: string | null;
  logoImageUrl?: string | null;
  tagline?: string | null;
  bio?: string | null;
  theme?: StorefrontTheme | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  socialLinks?: StorefrontSocialLinks | null;
  published?: boolean;
  featuredListingIds?: string[] | null;
  bundleDiscountBps?: number;
  shipFromCity?: string | null;
  shipFromState?: string | null;
  shipFromZip?: string | null;
  shipFromCountry?: string | null;
  /** @deprecated A policy-preset field now (1119): resolved through the store's presets — use `getPolicies` / `setPolicies` and the preset fields. Kept as an alias for one release. */
  offersFreeShipping?: boolean;
  /** @deprecated A policy-preset field now (1119): resolved through the store's presets — use `getPolicies` / `setPolicies` and the preset fields. Kept as an alias for one release. */
  offersLocalPickup?: boolean;
  acceptsCustomOrders?: boolean;
  /** @deprecated A policy-preset field now (1119): resolved through the store's presets — use `getPolicies` / `setPolicies` and the preset fields. Kept as an alias for one release. */
  localCourierEnabled?: boolean;
  /** @deprecated A policy-preset field now (1119): resolved through the store's presets — use `getPolicies` / `setPolicies` and the preset fields. Kept as an alias for one release. */
  freeShippingThresholdCents?: number | null;
  returnName?: string | null;
  returnStreet1?: string | null;
  returnStreet2?: string | null;
  returnCity?: string | null;
  returnState?: string | null;
  returnZip?: string | null;
  returnCountry?: string | null;
  returnPolicy?: Record<string, unknown> | null;
  shippingPolicy?: Record<string, unknown> | null;
  paymentPolicy?: Record<string, unknown> | null;
  /** Pick an address-book entry to ship from (copied into shipFrom*); null unlinks. Sending shipFrom* without it makes the location this store's own. */
  shipFromAddressId?: string | null;
  /** Pick an address-book entry for returns (copied into return*); null unlinks. */
  returnAddressId?: string | null;
  /** @deprecated A policy-preset field now (1119): resolved through the store's presets — use `getPolicies` / `setPolicies` and the preset fields. Kept as an alias for one release. */
  acceptsLayaway?: boolean;
  matchOwnPrices?: boolean;
  /** @deprecated A policy-preset field now (1119): resolved through the store's presets — use `getPolicies` / `setPolicies` and the preset fields. Kept as an alias for one release. */
  sellerProtections?: string[];
  /** @deprecated A policy-preset field now (1119): resolved through the store's presets — use `getPolicies` / `setPolicies` and the preset fields. Kept as an alias for one release. */
  requestArrivalCondition?: boolean;
  /** @deprecated A policy-preset field now (1119): resolved through the store's presets — use `getPolicies` / `setPolicies` and the preset fields. Kept as an alias for one release. */
  arrivalConditionWindowHours?: number;
}

export interface StorefrontListResponse { data: Storefront[] }
/** A store's brand kit colour slots: hex `#rrggbb`, null = not set. */
export interface StoreBrandColors {
  primary: string | null;
  accent: string | null;
  ink: string | null;
  paper: string | null;
}

export type StoreBrandFont =
  | 'inter' | 'dm-sans' | 'manrope' | 'poppins' | 'montserrat' | 'space-grotesk' | 'syne' | 'playfair' | 'cormorant'
  | 'fraunces' | 'dm-serif' | 'libre-baskerville' | 'bebas-neue' | 'archivo-black' | 'caveat' | 'jetbrains-mono';

export type StoreBrandTone = 'friendly' | 'professional' | 'playful' | 'minimal';

/** One logo, palette, pair of fonts and voice every channel of the store starts from. */
export interface StoreBrandKit {
  logoUrl: string | null;
  markUrl: string | null;
  colors: StoreBrandColors;
  fonts: { heading: StoreBrandFont | null; body: StoreBrandFont | null };
  voice: { tone: StoreBrandTone | null; use: string[]; avoid: string[]; signOff: string | null };
  packagingNote: string | null;
}

export interface StoreBrandKitView {
  storefrontId: string;
  /** What was saved. */
  kit: StoreBrandKit;
  /** `kit` with unset logo/colours filled from the store's theme and Shop profile: what its channels draw. */
  effective: StoreBrandKit;
}

/** Any subset; null clears a field; colors, fonts and voice merge (use/avoid replace their lists). */
export interface StoreBrandKitUpdate {
  logoUrl?: string | null;
  markUrl?: string | null;
  colors?: Partial<StoreBrandColors>;
  fonts?: { heading?: StoreBrandFont | null; body?: StoreBrandFont | null };
  voice?: { tone?: StoreBrandTone | null; use?: string[]; avoid?: string[]; signOff?: string | null };
  packagingNote?: string | null;
}

export interface StorefrontResponse { data: Storefront }
export interface StorefrontOkResponse { ok: true }
export interface StorefrontTeamGrantList { data: StorefrontTeamGrant[] }
export interface StorefrontSectionList { data: StorefrontSection[] }

export class StorefrontsResource {
  constructor(private http: HttpClient) {}

  // ── Onboarding (optional) ──

  /** Crossly Shop setup state: every step (all skippable), the listing-gate requirements, payouts readiness. */
  onboarding() {
    return this.http.request<StorefrontOnboarding>({ method: 'GET', path: '/v1/storefronts/onboarding' });
  }

  /** Skip/dismiss the wizard: your default store exists afterwards, with a generated name. Idempotent. */
  skipOnboarding(opts: IdempotencyOpts = {}) {
    return this.http.request<StorefrontResponse>({
      method: 'POST',
      path: '/v1/storefronts/onboarding/skip',
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Another generated store name with a free matching slug. */
  suggestName() {
    return this.http.request<CreateStorefrontOnboardingSuggestResponse>({ method: 'POST', path: '/v1/storefronts/onboarding/suggest' });
  }

  // ── Stores ──

  /** Your stores, default first. */
  list(params: { includeArchived?: boolean } = {}) {
    return this.http.request<StorefrontListResponse>({
      method: 'GET',
      path: '/v1/storefronts',
      query: params.includeArchived ? { includeArchived: 'true' } : undefined,
    });
  }

  /** Create a store. Your first store becomes the default. */
  create(body: StorefrontCreate, opts: IdempotencyOpts = {}) {
    return this.http.request<StorefrontResponse>({
      method: 'POST',
      path: '/v1/storefronts',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Is this slug free (shape, reserved words, current and retired slugs)? */
  slugAvailable(slug: string) {
    return this.http.request<StorefrontSlugAvailability>({ method: 'GET', path: '/v1/storefronts/slug-available', query: { slug } });
  }

  /** One store. */
  get(id: string) {
    return this.http.request<StorefrontResponse>({ method: 'GET', path: `/v1/storefronts/${encodeURIComponent(id)}` });
  }

  /** Rename a store. Never changes the slug or your @handle. */
  rename(id: string, name: string) {
    return this.http.request<StorefrontResponse>({ method: 'PATCH', path: `/v1/storefronts/${encodeURIComponent(id)}`, body: { name } });
  }

  /** Archive a store (another becomes default if this one was). */
  archive(id: string) {
    return this.http.request<StorefrontResponse>({ method: 'DELETE', path: `/v1/storefronts/${encodeURIComponent(id)}` });
  }

  /** Change the slug; the old slug keeps redirecting. */
  changeSlug(id: string, slug: string) {
    return this.http.request<StorefrontResponse>({ method: 'PUT', path: `/v1/storefronts/${encodeURIComponent(id)}/slug`, body: { slug } });
  }

  /** Set status: draft | live | paused | archived. */
  setStatus(id: string, status: StorefrontStatus) {
    return this.http.request<StorefrontResponse>({ method: 'PUT', path: `/v1/storefronts/${encodeURIComponent(id)}/status`, body: { status } });
  }

  /** Set the store's currency (ISO 4217, e.g. `GBP`). */
  setCurrency(id: string, currency: string) {
    return this.http.request<StorefrontResponse>({ method: 'PUT', path: `/v1/storefronts/${encodeURIComponent(id)}/currency`, body: { currency } });
  }

  /** The store's brand kit: what was saved (`kit`) and what its channels draw (`effective`). */
  brandKit(id: string) {
    return this.http.request<{ data: StoreBrandKitView }>({ method: 'GET', path: `/v1/storefronts/${encodeURIComponent(id)}/brand-kit` });
  }

  /** Change the store's brand kit (any subset; null clears). Its site, profile, lookbooks, stories and AI copy follow. */
  updateBrandKit(id: string, body: StoreBrandKitUpdate, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: StoreBrandKitView }>({
      method: 'PUT',
      path: `/v1/storefronts/${encodeURIComponent(id)}/brand-kit`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Make this store your default. */
  setDefault(id: string) {
    return this.http.request<StorefrontResponse>({ method: 'PUT', path: `/v1/storefronts/${encodeURIComponent(id)}/default` });
  }

  /** Flip a store live. 422 `storefront_requirements_missing` with `details.missing` when not set up. */
  publish(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<StorefrontResponse>({
      method: 'POST',
      path: `/v1/storefronts/${encodeURIComponent(id)}/publish`,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** What the store still needs before a NEW Crossly listing can publish into it. */
  requirements(id: string) {
    return this.http.request<{ data: StorefrontRequirements }>({ method: 'GET', path: `/v1/storefronts/${encodeURIComponent(id)}/requirements` });
  }

  // ── Settings ──

  getSettings(id: string) {
    return this.http.request<{ data: StorefrontSettings | null }>({ method: 'GET', path: `/v1/storefronts/${encodeURIComponent(id)}/settings` });
  }

  /** Omitted = unchanged, null clears. */
  updateSettings(id: string, body: StorefrontSettingsUpdate, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: StorefrontSettings | null }>({
      method: 'PUT',
      path: `/v1/storefronts/${encodeURIComponent(id)}/settings`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** The store's policies: per kind the preset it picked and what it resolves to. */
  getPolicies(id: string) {
    return this.http.request<{ data: StorePolicies }>({ method: 'GET', path: `/v1/storefronts/${encodeURIComponent(id)}/policies` });
  }

  /** Pick the store's shipping / return / payment presets (null = your default). Omitted = unchanged. */
  setPolicies(id: string, body: StorePoliciesUpdate, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: StorePolicies }>({
      method: 'PUT',
      path: `/v1/storefronts/${encodeURIComponent(id)}/policies`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Create a preset of `kind` from this store's current terms and assign it to the store. */
  createPolicyFromTerms(id: string, kind: 'shipping' | 'return' | 'payment', opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: { preset: PolicyPreset; policies: StorePolicies } }>({
      method: 'POST',
      path: `/v1/storefronts/${encodeURIComponent(id)}/policies/from-terms`,
      body: { kind },
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /**
   * Make a store use your shared policies: a non-default store drops its own
   * return/shipping/payment policy copies and shows your default policies
   * from then on. No change on the default store.
   */
  useSharedPolicies(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: StorefrontSettings | null }>({
      method: 'POST',
      path: `/v1/storefronts/${encodeURIComponent(id)}/policies/use-shared`,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  // ── Sections ──

  listSections(id: string) {
    return this.http.request<StorefrontSectionList>({ method: 'GET', path: `/v1/storefronts/${encodeURIComponent(id)}/sections` });
  }

  createSection(id: string, body: StorefrontSectionCreate, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: StorefrontSection }>({
      method: 'POST',
      path: `/v1/storefronts/${encodeURIComponent(id)}/sections`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Every section id, top to bottom. */
  reorderSections(id: string, ids: string[]) {
    return this.http.request<StorefrontSectionList>({ method: 'PUT', path: `/v1/storefronts/${encodeURIComponent(id)}/sections/reorder`, body: { ids } });
  }

  updateSection(id: string, sectionId: string, body: StorefrontSectionUpdate) {
    return this.http.request<{ data: StorefrontSection }>({
      method: 'PATCH',
      path: `/v1/storefronts/${encodeURIComponent(id)}/sections/${encodeURIComponent(sectionId)}`,
      body,
    });
  }

  deleteSection(id: string, sectionId: string) {
    return this.http.request<StorefrontOkResponse>({
      method: 'DELETE',
      path: `/v1/storefronts/${encodeURIComponent(id)}/sections/${encodeURIComponent(sectionId)}`,
    });
  }

  // ── Listings ──

  /** Move a Crossly listing (by platform_listing id) into this store. */
  moveListing(id: string, platformListingId: string) {
    return this.http.request<StorefrontOkResponse>({
      method: 'POST',
      path: `/v1/storefronts/${encodeURIComponent(id)}/listings/${encodeURIComponent(platformListingId)}/move`,
    });
  }

  // ── Team access ──

  /** Every active per-store grant you have made. */
  listTeamAccess() {
    return this.http.request<StorefrontTeamGrantList>({ method: 'GET', path: '/v1/storefronts/team-access' });
  }

  /** Grant (or replace) a member's access to one store, or every store (storefrontId null). */
  grantTeamAccess(body: StorefrontTeamGrantInput) {
    return this.http.request<StorefrontOkResponse>({ method: 'PUT', path: '/v1/storefronts/team-access', body });
  }

  revokeTeamAccess(body: StorefrontTeamRevokeInput) {
    return this.http.request<StorefrontOkResponse>({ method: 'DELETE', path: '/v1/storefronts/team-access', body });
  }
}
