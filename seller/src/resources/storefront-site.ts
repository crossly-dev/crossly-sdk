import type { HttpClient, IdempotencyOpts } from './_shared.js';
import type { StorefrontResponse2, StorefrontResponse3 } from '../generated/api-types.js';

// ─── Store website + shop profile (docs/STOREFRONT-SITES.md) ────────────
//
// The full design schema is @crosslister/shared/storefront-site (SiteDesign): theme, header, announcement,
// footer, popup, seo, pages[] of sections (32 kinds) and templates. The SDK types the parts integrations
// usually touch and passes the rest through, so a design read with `site.get()` can be edited and saved back.

export type SmartRule =
  | 'newest' | 'price_drops' | 'best_sellers' | 'most_viewed' | 'most_saved' | 'on_sale' | 'under_price' | 'back_in_stock' | 'ending_soon';
export type ListingSort = 'manual' | 'newest' | 'price_asc' | 'price_desc' | 'popular' | 'title';

/** Where a rail, grid or shelf gets its listings. Every filter narrows; `limit` caps (1..48). */
export interface ListingSource {
  mode: 'manual' | 'tags' | 'category' | 'smart' | 'all';
  /** manual: platform_listing ids in order (≤ 200). */
  listingIds?: string[];
  tags?: string[];
  tagMatch?: 'any' | 'all';
  category?: { main: string; sub?: string | null; sub2?: string | null } | null;
  smart?: SmartRule;
  priceMinCents?: number | null;
  priceMaxCents?: number | null;
  conditions?: string[];
  excludeTags?: string[];
  sort: ListingSort;
  limit: number;
}

export interface SiteListingCard {
  id: string;
  slug: string;
  title: string;
  priceCents: number;
  compareAtCents: number | null;
  currency: string;
  imageUrl: string | null;
  imageUrl2: string | null;
  condition: string | null;
  brand: string | null;
  size: string | null;
  tags: string[];
  quantity: number;
  href: string;
  createdAt: string;
}

export interface SiteSection {
  id: string;
  kind: string;
  enabled: boolean;
  visibility: { desktop: boolean; mobile: boolean };
  style: Record<string, unknown>;
  settings: Record<string, unknown>;
}

export interface SitePage {
  id: string;
  /** '' = the home page (always first). */
  slug: string;
  title: string;
  visible: boolean;
  seo: { title: string; description: string } | null;
  sections: SiteSection[];
}

/** The seller's own pixels (IDs only; the site builds every snippet) and the cookie banner in front of them. */
export interface SiteTracking {
  /** `G-XXXXXXX`. */
  ga4Id: string | null;
  /** Digits. */
  metaPixelId: string | null;
  /** Upper-case letters and digits. */
  tiktokPixelId: string | null;
  /** Digits. */
  pinterestTagId: string | null;
  /** `AW-123456789`. */
  googleAdsId: string | null;
  /** The purchase conversion label (after the slash in `AW-…/label`). */
  googleAdsConversionLabel: string | null;
  /** 'banner': nothing loads until the visitor accepts; 'off': pixels load at once. */
  consentMode: 'banner' | 'off';
  consentCopy: { message: string; acceptLabel: string; declineLabel: string };
}

/** A complete website design. Save it back whole: `draft` validates every field. */
export interface SiteDesign {
  version: 1;
  theme: Record<string, unknown>;
  header: Record<string, unknown>;
  announcement: Record<string, unknown>;
  footer: Record<string, unknown>;
  popup: Record<string, unknown>;
  seo: { title: string; description: string; ogImageUrl: string | null; faviconUrl: string | null };
  /** Pixel IDs and the cookie banner. Optional on a save: a design sent without it keeps the current one. */
  tracking?: SiteTracking;
  pages: SitePage[];
  templates: Record<string, unknown>;
}

export interface SiteEditorState {
  storefrontId: string;
  slug: string;
  storeName: string;
  draft: SiteDesign;
  published: SiteDesign | null;
  publishedAt: string | null;
  draftUpdatedAt: string | null;
  hasUnpublishedChanges: boolean;
  siteEnabled: boolean;
  customDomain: string | null;
  customDomainVerified: boolean;
}

export interface SiteVersionSummary {
  id: string;
  createdAt: string;
  reason: 'publish' | 'autosave' | 'restore' | 'template';
  label: string | null;
  byName: string | null;
}

export interface ResolvedSite {
  store: Record<string, unknown> & { id: string; slug: string; name: string };
  design: SiteDesign;
  page: SitePage;
  /** section id → its listings. */
  listings: Record<string, SiteListingCard[]>;
  /** section id → extra data (reviews, events, lookbooks, category tiles, highlights). */
  extras: Record<string, unknown>;
  preview: boolean;
}

export interface StoreMerchFacets {
  tags: { tag: string; count: number }[];
  categories: { main: string; sub: string | null; count: number }[];
  conditions: { condition: string; count: number }[];
  brands: { brand: string; count: number }[];
  priceRangeCents: { min: number; max: number } | null;
  listingCount: number;
}

export type ProfileBlock = 'highlights' | 'about' | 'shelves' | 'lookbooks' | 'catalogs' | 'events' | 'reviews' | 'policies' | 'club';

/** The Crossly Shop page (/shop/s/:slug): Crossly's look, your content. */
export interface ShopProfile {
  version: 1;
  bannerImageUrl: string | null;
  logoImageUrl: string | null;
  tagline: string;
  bio: string;
  /** One of the profile accents (#10b981, #0ea5e9, #6366f1, #a855f7, #ec4899, #f43f5e, #f97316, #eab308, #84cc16, #14b8a6, #64748b, #111827). */
  accent: string;
  announcement: { enabled: boolean; text: string };
  /** ≤ 6. */
  shelves: { id: string; title: string; source: ListingSource; layout: 'rail' | 'grid' }[];
  blocks: { kind: ProfileBlock; visible: boolean }[];
  allItems: { sort: ListingSort; showTagFilters: boolean; showCategoryFilters: boolean; programChips?: string[] };
  linkWebsite: boolean;
  /** Load the published website's pixels (behind its cookie banner) on this page too. Optional on a save (default false). */
  useSiteTracking?: boolean;
}

/* ------------------------------------------------------------ Journal (site-blog-pages) */

/** A Journal post's content: what the editor edits and Publish copies live. */
export interface SitePostContent {
  /** ≤ 140. */
  title: string;
  /** ≤ 400. */
  excerpt: string;
  coverImageUrl: string | null;
  /** ≤ 12 tags of ≤ 40. */
  tags: string[];
  seo: { title: string; description: string } | null;
  /** Sections from the site's section library (product_grid, rich_text, lookbooks, ...); ≤ 30. */
  sections: SiteSection[];
}

export interface SitePost {
  id: string;
  /** lowercase-kebab, unique per store: the post is at /journal/:slug. */
  slug: string;
  status: 'draft' | 'published';
  draft: SitePostContent;
  published: SitePostContent | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  hasUnpublishedChanges: boolean;
}

export interface SitePostSummary {
  id: string;
  slug: string;
  status: 'draft' | 'published';
  title: string;
  excerpt: string;
  coverImageUrl: string | null;
  tags: string[];
  publishedAt: string | null;
  updatedAt: string;
  hasUnpublishedChanges: boolean;
}

export class StorefrontSiteResource {
  constructor(private http: HttpClient) {}

  /** The website: draft, live design, timestamps, on/off, custom domain. */
  get() {
    return this.http.request<{ data: SiteEditorState }>({ method: 'GET', path: '/v1/storefront/site' });
  }

  /** Save the draft (a complete design; strictly validated, sanitized). Buyers see nothing until publish. */
  saveDraft(design: SiteDesign, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: SiteEditorState }>({ method: 'PUT', path: '/v1/storefront/site/draft', body: { design }, idempotencyKey: opts.idempotencyKey });
  }

  /** Draft → live; keeps a publish version. */
  publish(body: { label?: string | null } = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: SiteEditorState }>({ method: 'POST', path: '/v1/storefront/site/publish', body, idempotencyKey: opts.idempotencyKey });
  }

  /** Saved versions, newest first (≤ 30). */
  listVersions() {
    return this.http.request<{ data: SiteVersionSummary[] }>({ method: 'GET', path: '/v1/storefront/site/versions' });
  }

  /** A version → the draft (the current draft is kept as a version first). */
  restoreVersion(id: string) {
    return this.http.request<{ data: SiteEditorState }>({ method: 'POST', path: `/v1/storefront/site/versions/${encodeURIComponent(id)}/restore` });
  }

  /** Website on/off (on needs a publish). */
  setEnabled(enabled: boolean) {
    return this.http.request<{ data: SiteEditorState }>({ method: 'PUT', path: '/v1/storefront/site/enabled', body: { enabled } });
  }

  /** A starter site → the draft. Ids: vintage, sneakers, streetwear, collectibles, boutique, home, minimal, drop, general. */
  applyStarter(starterId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: SiteEditorState }>({ method: 'POST', path: '/v1/storefront/site/starter', body: { starterId }, idempotencyKey: opts.idempotencyKey });
  }

  /** An unsaved design's page resolved like the live site. */
  preview(design: SiteDesign, pageSlug = '') {
    return this.http.request<{ data: ResolvedSite }>({ method: 'POST', path: '/v1/storefront/site/preview', body: { design, pageSlug } });
  }

  /** The live listings a source selects, and how many match. */
  resolveSource(source: ListingSource) {
    return this.http.request<{ data: { items: SiteListingCard[]; total: number } }>({ method: 'POST', path: '/v1/storefront/site/resolve', body: { source } });
  }

  /** Auto-build: sections proposed from your inventory (not saved). */
  suggestSections() {
    return this.http.request<{ data: { sections: SiteSection[] } }>({ method: 'POST', path: '/v1/storefront/site/suggest' });
  }

  /** Your tags, categories, conditions, brands and price range. */
  merch() {
    return this.http.request<{ data: StoreMerchFacets }>({ method: 'GET', path: '/v1/storefront/merch' });
  }

  /** The shop profile. */
  getProfile() {
    return this.http.request<{ data: { profile: ShopProfile } }>({ method: 'GET', path: '/v1/storefront/profile' });
  }

  /** Replace the shop profile (saved straight away). */
  updateProfile(profile: ShopProfile, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: { profile: ShopProfile } }>({ method: 'PUT', path: '/v1/storefront/profile', body: { profile }, idempotencyKey: opts.idempotencyKey });
  }

  /** Profile shelves proposed from your inventory (not saved). */
  suggestShelves() {
    return this.http.request<{ data: { shelves: ShopProfile['shelves'] } }>({ method: 'POST', path: '/v1/storefront/profile/suggest-shelves' });
  }

  /** Journal posts (drafts and published), newest change first. */
  listPosts() {
    return this.http.request<{ data: SitePostSummary[] }>({ method: 'GET', path: '/v1/storefront/site/posts' });
  }

  /** A new draft post; the slug comes from the title when omitted. */
  createPost(body: { slug?: string; content?: SitePostContent } = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: SitePost }>({ method: 'POST', path: '/v1/storefront/site/posts', body, idempotencyKey: opts.idempotencyKey });
  }

  getPost(id: string) {
    return this.http.request<{ data: SitePost }>({ method: 'GET', path: `/v1/storefront/site/posts/${encodeURIComponent(id)}` });
  }

  /** Save a post's draft (complete content) and/or change its slug. Buyers see nothing until publishPost. */
  updatePost(id: string, body: { slug?: string; content?: SitePostContent }, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: SitePost }>({ method: 'PUT', path: `/v1/storefront/site/posts/${encodeURIComponent(id)}`, body, idempotencyKey: opts.idempotencyKey });
  }

  /** Draft → live at /journal/:slug (and in the RSS feed and sitemap). */
  publishPost(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: SitePost }>({ method: 'POST', path: `/v1/storefront/site/posts/${encodeURIComponent(id)}/publish`, idempotencyKey: opts.idempotencyKey });
  }

  /** Take a post down (the draft stays). */
  unpublishPost(id: string) {
    return this.http.request<{ data: SitePost }>({ method: 'POST', path: `/v1/storefront/site/posts/${encodeURIComponent(id)}/unpublish` });
  }

  deletePost(id: string) {
    return this.http.request<{ data: { ok: true } }>({ method: 'DELETE', path: `/v1/storefront/site/posts/${encodeURIComponent(id)}` });
  }

  /** W6: the store's trade (wholesale) site: draft, live design, on/off and gating. */
  tradeSite() {
    return this.http.request<StorefrontResponse3>({ method: 'GET', path: '/v1/storefront/trade-site' });
  }

  saveTradeSiteDraft(design: unknown, opts: IdempotencyOpts = {}) {
    return this.http.request<StorefrontResponse2>({ method: 'PUT', path: '/v1/storefront/trade-site/draft', body: { design }, idempotencyKey: opts.idempotencyKey });
  }

  publishTradeSite(body: { label?: string } = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<StorefrontResponse2>({ method: 'POST', path: '/v1/storefront/trade-site/publish', body, idempotencyKey: opts.idempotencyKey });
  }

  setTradeSiteEnabled(enabled: boolean) {
    return this.http.request<StorefrontResponse3>({ method: 'PUT', path: '/v1/storefront/trade-site/enabled', body: { enabled } });
  }

  /** public | prices_private | approved_only */
  setTradeSiteGating(gating: 'public' | 'prices_private' | 'approved_only') {
    return this.http.request<StorefrontResponse3>({ method: 'PUT', path: '/v1/storefront/trade-site/gating', body: { gating } });
  }

  /** W6: a trade starter → the trade draft (the old draft is kept as a version). Ids: trade_classic, trade_line_sheet, trade_brand_house, trade_apply_first. */
  applyTradeSiteStarter(starterId: 'trade_classic' | 'trade_line_sheet' | 'trade_brand_house' | 'trade_apply_first', opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: SiteEditorState }>({ method: 'POST', path: '/v1/storefront/trade-site/starter', body: { starterId }, idempotencyKey: opts.idempotencyKey });
  }

  /** W6 trade Auto-build: trade site sections proposed from your wholesale catalogs (not saved). */
  suggestTradeSiteSections() {
    return this.http.request<{ data: { sections: SiteSection[] } }>({ method: 'POST', path: '/v1/storefront/trade-site/suggest' });
  }

  /** W6: the listings a source selects on the trade site (only items in your wholesale catalogs), and how many match. */
  resolveTradeSiteSource(source: ListingSource) {
    return this.http.request<{ data: { items: SiteListingCard[]; total: number } }>({ method: 'POST', path: '/v1/storefront/trade-site/resolve', body: { source } });
  }
}
