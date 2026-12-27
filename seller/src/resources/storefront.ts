import type { HttpClient, IdempotencyOpts } from './_shared.js';

// ─── Storefront builder: design + sections ──────────────────────────────

export type StorefrontFont = 'system' | 'serif' | 'mono' | 'rounded' | 'display';
export type StorefrontDensity = 'compact' | 'comfortable' | 'spacious';
export type StorefrontButtonStyle = 'rounded' | 'pill' | 'square';

/** Colours are `#rrggbb`. Every key optional; unset keys use Crossly's defaults. */
export interface StorefrontTheme {
  primaryColor?: string;
  accentColor?: string;
  backgroundColor?: string;
  textColor?: string;
  font?: StorefrontFont;
  density?: StorefrontDensity;
  buttonStyle?: StorefrontButtonStyle;
}

export interface StorefrontSocialLinks {
  instagram?: string | null;
  tiktok?: string | null;
  x?: string | null;
  youtube?: string | null;
  facebook?: string | null;
  pinterest?: string | null;
  website?: string | null;
}

export interface StorefrontDesign {
  bannerImageUrl: string | null;
  logoImageUrl: string | null;
  tagline: string | null;
  bio: string | null;
  theme: StorefrontTheme | null;
  seoTitle: string | null;
  seoDescription: string | null;
  socialLinks: StorefrontSocialLinks | null;
  /** false = the design is a draft; buyers see the standard storefront. */
  published: boolean;
  publishedAt: string | null;
  customDomain: string | null;
  customDomainVerifiedAt: string | null;
}

/** Omitted = unchanged, null = cleared. seoTitle ≤ 70 chars, seoDescription ≤ 160. */
export interface StorefrontDesignUpdate {
  bannerImageUrl?: string | null;
  logoImageUrl?: string | null;
  tagline?: string | null;
  bio?: string | null;
  theme?: StorefrontTheme | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  socialLinks?: StorefrontSocialLinks | null;
  published?: boolean;
}

export type StorefrontSectionKind =
  | 'hero' | 'listings' | 'collections' | 'about' | 'policies' | 'social' | 'announcement' | 'faq' | 'creations';

/**
 * A storefront section. `listingIds` (platform_listing ids, in order) only
 * means something on a `listings` shelf. `config` by kind:
 *  - hero: { headline?, subheadline?, imageUrl?, ctaLabel?, ctaHref?, align?: 'left'|'center' }
 *  - listings: { layout?: 'grid'|'carousel' }
 *  - collections: { sectionIds?: string[] }  (shelves to tile; empty = all)
 *  - about: { body?, imageUrl? }
 *  - policies: { show?: ('returns'|'shipping'|'payment')[] }
 *  - social: {}
 *  - announcement: { text, href? }
 *  - faq: { items: { q, a }[] }  (≤ 20)
 */
export interface StorefrontSection {
  id: string;
  kind: StorefrontSectionKind;
  title: string;
  position: number;
  visible: boolean;
  listingIds: string[];
  config: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface StorefrontSectionCreate {
  kind?: StorefrontSectionKind;
  title?: string;
  listingIds?: string[];
  config?: Record<string, unknown>;
  visible?: boolean;
}

export interface StorefrontSectionUpdate {
  title?: string;
  listingIds?: string[];
  visible?: boolean;
  position?: number;
  config?: Record<string, unknown>;
}

export class StorefrontResource {
  constructor(private http: HttpClient) {}

  /** Your storefront design (banner, logo, theme, SEO, social links, published). */
  get() {
    return this.http.request<{ data: StorefrontDesign }>({ method: 'GET', path: '/v1/storefront' });
  }

  /** Update the design. Omitted fields are unchanged; null clears. */
  update(body: StorefrontDesignUpdate, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: StorefrontDesign }>({
      method: 'PUT',
      path: '/v1/storefront',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Sections in display order. */
  listSections() {
    return this.http.request<{ data: StorefrontSection[] }>({ method: 'GET', path: '/v1/storefront/sections' });
  }

  /** Add a section at the bottom (kind defaults to a `listings` shelf). */
  createSection(body: StorefrontSectionCreate, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: StorefrontSection }>({
      method: 'POST',
      path: '/v1/storefront/sections',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Rename, show/hide, refill or reconfigure a section. */
  updateSection(id: string, body: StorefrontSectionUpdate) {
    return this.http.request<{ data: StorefrontSection }>({
      method: 'PATCH',
      path: `/v1/storefront/sections/${encodeURIComponent(id)}`,
      body,
    });
  }

  /** Remove a section (listings on a shelf stay live). */
  deleteSection(id: string) {
    return this.http.request<{ data: { ok: true } }>({
      method: 'DELETE',
      path: `/v1/storefront/sections/${encodeURIComponent(id)}`,
    });
  }

  /** Set the order: every section id, top to bottom. */
  reorderSections(ids: string[]) {
    return this.http.request<{ data: StorefrontSection[] }>({
      method: 'PUT',
      path: '/v1/storefront/sections/reorder',
      body: { ids },
    });
  }
}
