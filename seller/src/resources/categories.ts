import type { HttpClient } from './_shared.js';

/** One of Crossly's canonical categories (the `categoryId` a listing takes). */
export interface CanonicalCategory {
  id: string;
  /** Root-first, ' > '-joined. */
  path: string;
  label: string;
  breadcrumb: string[];
}

/** A next-level branch when browsing the tree. */
export interface CategoryBranch {
  name: string;
  path: string;
  categoryCount: number;
}

export interface CategorySearchResult {
  data: CanonicalCategory[];
  /** Next level under `path` when browsing (no `q`); null when searching. */
  meta: { branches: CategoryBranch[] | null };
}

/** The category a canonical concept maps to on one marketplace. */
export interface MarketplaceCategory {
  categoryId: string;
  path: string | null;
  method: string;
  confidence: number;
}

export interface CanonicalCategoryDetail extends CanonicalCategory {
  marketplaces: Record<string, MarketplaceCategory>;
}

/** One item specific of a category. */
export interface CategoryAspect {
  /** Use this as the key in a listing's `itemSpecifics`. */
  name: string;
  key: string;
  required: boolean;
  cardinality: 'SINGLE' | 'MULTI';
  /** Any text is accepted. */
  freeText: boolean;
  values: string[];
  valuesTruncated: boolean;
  /** Marketplace -> the attribute name it uses. */
  marketplaces: Record<string, { attribute: string }>;
}

export interface CategoryAspectList {
  data: CategoryAspect[];
  meta: { categoryId: string; path: string; ebayCategoryId: string | null };
}

/** A marketplace's own photos: the subset and order, by the listing's image URLs (feature per-marketplace-photos). */
export interface PhotosOverride {
  ids: string[];
}

/** Structured fields a channel app may send on listings.create / update (alongside `data` / `changes`). */
export interface ChannelListingFields {
  /** A canonical category id (taxonomy.canonical.search). */
  categoryId?: string;
  /** Aspect name -> value or values. */
  itemSpecifics?: Record<string, string | string[]>;
  /** Refuse instead of warn when a required aspect is missing. */
  strictItemSpecifics?: boolean;
  condition?: 'new' | 'like_new' | 'good' | 'fair' | 'poor' | 'refurbished';
  brand?: string;
  /**
   * Per-marketplace overrides: a key replaces the master value on that marketplace only. `photos` picks which of the
   * listing's photos that marketplace gets and in what order: `{ depop: { photos: { ids: [<photo url>, …] } } }`
   * (ids are the listing's image URLs; omitted = every photo in the listing's order).
   */
  overrides?: Record<string, Record<string, string | number | boolean | PhotosOverride>>;
  /** Preset ids from policyPresets.grouped(); null = the marketplace's own default; omitted = your default. */
  policies?: { shippingPresetId?: string | null; returnPresetId?: string | null; paymentPresetId?: string | null };
  /** Your id for the listing; a repeat create returns the existing listing (`existing: true`). */
  clientReferenceId?: string;
  /**
   * eBay-shaped shipping, accepted so a tool built for eBay can send what it sends eBay (also inside
   * `data` / `changes`, camelCase or PascalCase). Inline Flat / Free / Calculated becomes a shipping policy
   * with those terms; eBay policy ids are used for eBay only. What was mapped or ignored is in `warnings`.
   */
  ShippingDetails?: EbayShippingDetails;
  shippingDetails?: EbayShippingDetails;
  DispatchTimeMax?: number;
  dispatchTimeMax?: number;
  packageWeightAndSize?: {
    weight?: { value: number | string; unit: 'POUND' | 'OUNCE' | 'KILOGRAM' | 'GRAM' };
    dimensions?: {
      length: number | string;
      width: number | string;
      height: number | string;
      unit: 'INCH' | 'CENTIMETER';
    };
  };
  listingPolicies?: { fulfillmentPolicyId?: string; paymentPolicyId?: string; returnPolicyId?: string };
}

/** eBay Trading ShippingDetails, as Crossly reads it. Amounts: a number, a string or `{ value, currencyID }`. */
export interface EbayShippingDetails {
  ShippingType?: 'Flat' | 'Calculated' | 'Free' | string;
  ShippingServiceOptions?: Array<{
    ShippingService?: string;
    ShippingServiceCost?: number | string | { value: number | string; currencyID?: string };
    ShippingServiceAdditionalCost?: number | string | { value: number | string; currencyID?: string };
    FreeShipping?: boolean;
    ShippingServicePriority?: number;
  }>;
  [key: string]: unknown;
}

/**
 * Crossly's canonical categories: search or browse, read one with its
 * per-marketplace mapping, and list its item specifics. Feed the id to
 * `listings.create({ categoryId, itemSpecifics, ... })`.
 */
export class CategoriesResource {
  constructor(private http: HttpClient) {}

  /** Search by `q`, browse a branch by `path`; `meta.branches` is the next level when browsing. */
  search(params: { q?: string; path?: string; limit?: number } = {}) {
    return this.http.request<CategorySearchResult>({ method: 'GET', path: '/v1/categories/search', query: params });
  }
  /** One category and the category it maps to on each marketplace. */
  get(id: string) {
    return this.http.request<CanonicalCategoryDetail>({
      method: 'GET',
      path: `/v1/categories/${encodeURIComponent(id)}`,
    });
  }
  /** Item specifics: required/optional, cardinality, known values, per-marketplace attribute names. */
  aspects(id: string, params: { valuesLimit?: number } = {}) {
    return this.http.request<CategoryAspectList>({
      method: 'GET',
      path: `/v1/categories/${encodeURIComponent(id)}/aspects`,
      query: params,
    });
  }
}
