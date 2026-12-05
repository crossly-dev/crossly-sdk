import type { UpdateDeveloperAppStoreResponse } from '../generated/api-types.js';
import type { HttpClient } from './_shared.js';

/**
 * The public app directories (/seller-apps, /buyer-apps, /apps), developer
 * earnings, and the developer's own app PROFILE + "Listed publicly" toggle.
 *
 * ── Your stores' apps (spec DV1, 2026-11-26) ───────────────────────────
 *
 * An OAuth app is owned by a STORE: what it earns (app-share fees) pays out to
 * that store's payout account. `mine`, `mineOne`, `register`, `update` and
 * `setStore` manage them and take a `storefrontId`; a teammate's token reaches
 * only the stores whose grant holds apps:read / apps:write. Rotating a secret
 * and deleting an app stay in Settings › API & developers. The MCP server
 * offers the reads and `setStore` only: minting a credential other people's
 * software authenticates with is not handed to an agent.
 *
 * `list` and `get` are the public directory (apps a developer submitted and
 * Crossly listed). `earnings` is a developer reading their own app's
 * revenue-share ledger and needs the `apps:read` scope.
 */

/** How an app makes money off the sellers who install it. */
export type AppMonetization = 'free' | 'revenue_share';

/** Who an app is for: which directory it lists in. `both` lists in each. */
export type AppAudience = 'seller' | 'buyer' | 'both';

/** One scope, in the consent screen's words. */
export interface AppCapability {
  id: string;
  label: string;
  description: string;
}

/** A labelled setup / docs link on a profile. */
export interface AppDocLink {
  label: string;
  url: string;
}

/** A listed app as it appears in the public directory. */
export interface ProductApp {
  clientId: string;
  /** Profile URL key: /seller-apps/<slug>. */
  slug: string | null;
  name: string;
  tagline: string | null;
  description: string | null;
  /** Markdown. Render it without raw HTML. */
  longDescription: string | null;
  category: string | null;
  audience: AppAudience;
  logoUrl: string | null;
  /** 4:1 hero image. */
  bannerUrl: string | null;
  screenshots: string[];
  demoVideoUrl: string | null;
  /** Curated by Crossly. */
  featured: boolean;
  /** "What it can access", in plain words. */
  capabilities: AppCapability[];
  revShareCapCents: number | null;
  revShareMinOrderCents: number | null;
  /** The consent screen's revenue-share line, or null for a free app. */
  revShareSummary: string | null;
  pricingNote: string | null;
  /** Where Install sends a person (the app starts its own OAuth). */
  installUrl: string | null;
  supportEmail: string | null;
  docsLinks: AppDocLink[];
  /** Live connections. */
  installCount: number;
  listedAt: string | null;
  /** Canonical profile path, e.g. `/seller-apps/labelbot`. */
  profilePath: string;
  /** Crossly reviewed and verified this app. */
  verified: boolean;
  /** "Built by": the developer or business name the app sets, else its store name, else its owner's display name. */
  developerName: string | null;
  /** OAuth scopes the app asks a seller to grant at install. */
  scopes: string[];
  monetization: AppMonetization;
  /** Revenue-share cut in basis points of the seller's net take-home, or null when `monetization` is `free`. */
  revShareBps: number | null;
  homepageUrl: string | null;
  supportUrl: string | null;
  privacyUrl: string | null;
  termsUrl: string | null;
}

export interface ProductAppListParams {
  /** `seller` (/seller-apps), `buyer` (/buyer-apps) or `all` (default). */
  directory?: 'seller' | 'buyer' | 'all';
  /** `popular` (installs, default), `newest`, or `verified` first. */
  sort?: 'popular' | 'newest' | 'verified';
  /** Only Crossly-featured apps. */
  featured?: boolean;
  /** Narrow to one directory category. */
  category?: string;
  /** Free-text search over name / tagline / developer. */
  q?: string;
  /** Page size. */
  limit?: number;
  /** Opaque cursor from the previous page's `meta.nextCursor`. */
  cursor?: string;
}

/** Running totals for one app's revenue-share earnings, in US cents. */
export interface AppEarningsSummary {
  /** Matured and payable now. */
  availableCents: number;
  /** Accrued but still in the hold window. */
  pendingCents: number;
  /** Already paid out. */
  paidCents: number;
  /** Everything ever accrued, gross of reversals and payouts. */
  lifetimeCents: number;
}

/** One line of the append-only earnings ledger. */
export interface AppEarningsLedgerEntry {
  id: string;
  /** `accrual` | `reversal` | `payout`. */
  kind: string;
  /** Signed: positive for an accrual, negative for a reversal/payout. */
  amountCents: number;
  /** The seller net take-home the cut was computed from. */
  basisCents: number;
  /** Basis points applied to `basisCents`. */
  bps: number;
  /** `pending` | `available` | `paid` | `reversed`. */
  status: string;
  /** The sale this line was earned on, when it was earned on a sale. */
  saleId: string | null;
  createdAt: string;
}

export interface AppEarnings {
  summary: AppEarningsSummary;
  ledger: AppEarningsLedgerEntry[];
  /** The store that owns the app and is paid what it earns. Null = held until a store is chosen. */
  store: { id: string; name: string } | null;
  /** True while the app has no store: earnings keep accruing and wait, never lost. */
  held: boolean;
}

/** Where an app stands in the list: deleted, waiting for a store, in review, listed, or simply active. */
export type DeveloperAppStatus = 'live' | 'in_review' | 'listed' | 'needs_store' | 'revoked';

/** One of your stores' OAuth apps (the secret hash is never returned). */
export interface DeveloperApp {
  id: string;
  name: string;
  description: string | null;
  clientId: string;
  clientSecretPrefix: string;
  redirectUris: string[];
  scopes: string[];
  isPublic: boolean;
  logoUrl: string | null;
  homepageUrl: string | null;
  listingStatus: AppListingStatus;
  monetization: AppMonetization;
  revShareBps: number | null;
  payoutMethod: 'external' | 'cbx';
  payoutState: string;
  /** The store that owns it. Null while it waits for its creator to choose one. */
  ownerStorefrontId: string | null;
  storeName: string | null;
  needsStoreChoice: boolean;
  /** Connected sellers right now. */
  installs: number;
  lifetimeEarningsCents: number;
  status: DeveloperAppStatus;
  createdAt: string;
  revokedAt: string | null;
}

export interface DeveloperAppStore {
  id: string;
  name: string;
  slug: string;
  isDefault: boolean;
}

export interface DeveloperAppListParams {
  storefrontId?: string;
  q?: string;
  status?: DeveloperAppStatus | 'all';
  page?: number;
  pageSize?: number;
}

/** Register / edit an app. `storefrontId` (register only) is the store that owns it and is paid what it earns. */
export interface DeveloperAppInput {
  storefrontId?: string;
  name: string;
  description?: string | null;
  homepageUrl?: string | null;
  logoUrl?: string | null;
  redirectUris: string[];
  scopes: string[];
  isPublic?: boolean;
  monetization?: AppMonetization;
  revShareBps?: number | null;
  revShareCapCents?: number | null;
  revShareMinOrderCents?: number | null;
  payoutMethod?: 'external' | 'cbx';
}

/** Your app's editable profile. Absent keys are kept on update; `null` clears. */
export interface AppProfileInput {
  name?: string;
  /**
   * Developer or business name (1–80), shown to sellers as "Built by" when they connect your app. `null` clears it
   * (back to your store name). A name passing as Crossly is refused (400). Changing it on a listed app sends it back
   * to review.
   */
  developerName?: string | null;
  slug?: string;
  tagline?: string | null;
  description?: string | null;
  longDescription?: string | null;
  category?: string | null;
  /** `auto` infers it from the app's scopes. */
  audience?: 'auto' | AppAudience;
  logoUrl?: string | null;
  /** 1600×400 recommended. Images off Crossly's CDN are copied onto it. */
  bannerUrl?: string | null;
  screenshots?: string[];
  demoVideoUrl?: string | null;
  homepageUrl?: string | null;
  installUrl?: string | null;
  supportEmail?: string | null;
  supportUrl?: string | null;
  privacyUrl?: string | null;
  termsUrl?: string | null;
  docsLinks?: AppDocLink[];
  pricingNote?: string | null;
}

export type AppListingStatus = 'unlisted' | 'pending_review' | 'listed' | 'rejected';

/** Your app's profile as you edit it, plus exactly how it renders publicly. */
export interface AppProfile {
  appId: string;
  listingStatus: AppListingStatus;
  /** Material fields changed since Crossly approved the listing. */
  pendingReviewChanges: string[];
  audience: AppAudience;
  audienceOverride: AppAudience | null;
  inferredAudience: AppAudience;
  /** Your developer or business name as set (null = not set). `preview.developerName` is what sellers see. */
  developerName?: string | null;
  /** What "Built by" shows while developerName is not set: your store name, else your display name. */
  developerNameFallback?: string | null;
  preview: ProductApp;
  /** Set on a write that changed the listing status. */
  decision?: { status: AppListingStatus; needsReview: boolean; changed: string[] } | null;
}

export class AppsResource {
  constructor(private http: HttpClient) {}

  /**
   * Browse the public app directory. Lists only apps Crossly has listed.
   * Envelope: `{ data }` with an optional `meta.nextCursor` — the canonical
   * /v1 cursor-list shape. No auth beyond a valid token.
   */
  list(params: ProductAppListParams = {}) {
    return this.http.request<{ data: ProductApp[]; meta?: { nextCursor?: string | null } }>({
      method: 'GET',
      path: '/v1/apps',
      query: params,
    });
  }

  /** One listed app by its OAuth `clientId` or its profile slug. */
  get(clientId: string) {
    return this.http.request<{ data: ProductApp }>({
      method: 'GET',
      path: `/v1/apps/${encodeURIComponent(clientId)}`,
    });
  }

  /**
   * Your app's revenue-share earnings: the running summary and the ledger
   * page, and the store it pays out to. Needs `apps:read` on the app's store.
   * `id` is the app's id (Settings › API & developers shows it), not a clientId.
   */
  earnings(appId: string) {
    return this.http.request<{ data: AppEarnings }>({
      method: 'GET',
      path: `/v1/apps/${encodeURIComponent(appId)}/earnings`,
    });
  }

  /**
   * Your app's listing allowance, read-only (only staff change it): whether sellers may list above their plan
   * through the app, the per-seller limit and the platform scope. Needs `apps:read` and a token that owns the app.
   */
  listingAllowance(appId: string) {
    return this.http.request<{
      data: {
        granted: boolean;
        enabled: boolean;
        /** 'separate' = its own per-seller pool; 'shared' = listings count toward the seller's plan. */
        limitMode: 'separate' | 'shared';
        /** Separate mode: 'total' live managed listings, or 'monthly' admitted this month. */
        limitPeriod: 'total' | 'monthly';
        perSellerListingLimit: number;
        platforms: string[];
        note: string | null;
        trustedForShopSpace: boolean;
      };
    }>({ method: 'GET', path: `/v1/apps/${encodeURIComponent(appId)}/listing-allowance` });
  }

  /**
   * Your stores' OAuth apps (and any of yours still waiting for a store). Needs `apps:read`. Filter by
   * `storefrontId`, `status` or `q`; `meta.stores` lists the stores you may register apps for.
   */
  mine(params: DeveloperAppListParams = {}) {
    return this.http.request<{
      data: DeveloperApp[];
      pagination?: { page: number; limit: number; total?: number; totalPages?: number };
      meta?: { stores: DeveloperAppStore[] };
    }>({ method: 'GET', path: '/v1/developer/apps', query: { ...params } });
  }

  /** One of your stores' apps, with the store that owns it. Needs `apps:read`. */
  mineOne(appId: string) {
    return this.http.request<{ data: DeveloperApp; meta?: { stores: DeveloperAppStore[] } }>({
      method: 'GET',
      path: `/v1/developer/apps/${encodeURIComponent(appId)}`,
    });
  }

  /**
   * Register an app for a store (`storefrontId`; default: your default store). Needs `apps:write`. The response's
   * `clientSecret` is shown ONCE: store it now.
   */
  register(input: DeveloperAppInput) {
    return this.http.request<{ data: DeveloperApp & { clientSecret: string | null } }>({
      method: 'POST',
      path: '/v1/developer/apps',
      body: input,
    });
  }

  /** Edit an app's credentials, redirect URIs, scopes and revenue share. Existing installs keep their agreed terms. */
  update(appId: string, input: Omit<DeveloperAppInput, 'storefrontId'>) {
    return this.http.request<{ data: { ok: true; listingStatus: AppListingStatus; reReview: string[] } }>({
      method: 'PATCH',
      path: `/v1/developer/apps/${encodeURIComponent(appId)}`,
      body: input,
    });
  }

  /**
   * Choose (or change) the store that owns an app: a store of the same business. Its unpaid earnings move with it;
   * its client id, secret, installs and webhooks do not change. Needs `apps:write`.
   */
  setStore(appId: string, storefrontId: string) {
    return this.http.request<UpdateDeveloperAppStoreResponse>({
      method: 'PUT',
      path: `/v1/developer/apps/${encodeURIComponent(appId)}/store`,
      body: { storefrontId },
    });
  }

  /** Your app's directory profile and listing state. Needs `apps:read`. */
  getProfile(appId: string) {
    return this.http.request<{ data: AppProfile }>({
      method: 'GET',
      path: `/v1/developer/apps/${encodeURIComponent(appId)}/profile`,
    });
  }

  /**
   * Edit your app's directory profile. Needs `apps:write`. Renaming a listed
   * app or changing its audience sends it back to Crossly review.
   */
  updateProfile(appId: string, input: AppProfileInput) {
    return this.http.request<{ data: AppProfile }>({
      method: 'PATCH',
      path: `/v1/developer/apps/${encodeURIComponent(appId)}/profile`,
      body: input,
    });
  }

  /**
   * Turn "Listed publicly" on or off. Needs `apps:write`. On: listed at once
   * if Crossly approved it before and its name/scopes/audience are unchanged,
   * otherwise `pending_review`. Off: unlisted immediately.
   */
  setListed(appId: string, listed: boolean) {
    return this.http.request<{ data: AppProfile }>({
      method: 'PUT',
      path: `/v1/developer/apps/${encodeURIComponent(appId)}/listing`,
      body: { listed },
    });
  }
}
