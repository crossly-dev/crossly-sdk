/**
 * Catalogue, monitor and checkout shapes for `BuyerResource`.
 *
 * Re-exported from `../buyer.js`, which stays the public import path —
 * nothing outside this directory should reach in here.
 */

import type { DescriptionBlock } from './description.js';

export interface CatalogItem {
  slug: string;
  title: string;
  priceCents: number;
  /** MSRP above the ask, or null. Never fabricated from a stale value. */
  compareAtCents: number | null;
  currency: string;
  condition: string | null;
  brand: string | null;
  categoryMain: string | null;
  categorySub: string | null;
  thumbnail: string | null;
  images: string[];
  sellerUsername: string | null;
  sellerDisplayName: string | null;
  /** Units a buyer can take right now. Reserved units are excluded. */
  quantityAvailable: number;
  listedAt: string | null;
  url: string;
}

export interface CatalogSearchParams {
  q?: string;
  brand?: string;
  category?: string;
  condition?: string;
  seller?: string;
  minPriceCents?: number;
  maxPriceCents?: number;
  /** ISO instant. Only listings that went live after it. */
  listedAfter?: string;
  inStockOnly?: boolean;
  /** `popular` is deliberately unavailable — see the class docblock. */
  sort?: 'newest' | 'price_low' | 'price_high';
  /** Max 100. */
  limit?: number;
  /** Opaque. Pass back what `meta.nextCursor` gave you. */
  cursor?: string;
}

export interface ListingDetail extends Omit<CatalogItem, 'url'> {
  /** Plain text (the blocks as text for an HTML template; a seller's own plain text unchanged). */
  description: string | null;
  /** The description to render: see DescriptionBlock. */
  descriptionBlocks: DescriptionBlock[];
  /** Resolves even when delisted or sold — see `available`. */
  status: string;
  available: boolean;
  size: string | null;
  color: string[] | null;
  /**
   * The options a buyer picks one of (a variation group's sizes, or the seller's own variants), or null when the
   * listing has none. With options, `quantityAvailable` is their total and a cart line must name one
   * (POST /v1/buyer/cart/items `listingVariantId`).
   */
  variants: ListingVariant[] | null;
  /**
   * Token-gated by the seller's loyalty tier (an `nft_gate` perk), or null when open to all: the collections
   * (`chain:contract`) whose holders in the tier may buy it, and whether YOU may buy it now (an active grant and a
   * token still held in a linked wallet). A locked listing is refused at cart and checkout.
   */
  tokenGate?: { collectionIds: string[]; unlocked: boolean } | null;
}

/** One option of a listing with options. */
export interface ListingVariant {
  id: string;
  /** "M", "M / Black". */
  name: string;
  /** { Size: 'M' }. */
  attributes: Record<string, string>;
  sku: string | null;
  /** What one unit costs now (its sale price when one runs). */
  priceCents: number;
  /** The option's list price. */
  listPriceCents: number;
  imageUrl: string | null;
  /** Units buyable now: a variation group's option carries its own listing's live stock. */
  quantityAvailable: number;
  available: boolean;
}

export interface Availability {
  slug: string;
  available: boolean;
  quantityAvailable: number;
  priceCents: number;
  currency: string;
  status: string;
}

export type MonitorKind = 'new_listing' | 'price_drop' | 'back_in_stock';

export interface Monitor {
  id: string;
  name: string;
  kind: MonitorKind;
  query: Record<string, unknown>;
  delivery: 'webhook' | 'poll';
  webhookUrl: string | null;
  /**
   * Returned ONLY when the monitor is created, and never again. Store it then
   * — a secret readable on every list is a secret that leaks through the first
   * screenshot or support paste.
   */
  webhookSecret?: string;
  active: boolean;
  pausedReason: string | null;
  matchCount: number;
  lastCheckedAt: string | null;
  lastMatchAt: string | null;
  createdAt: string;
}

export interface MonitorMatch {
  listingSlug: string;
  /** `-1` when this kind has no price trigger. */
  triggerPriceCents: number;
  deliveredAt: string | null;
  createdAt: string;
}

export interface CheckoutControls {
  patId: string;
  enabled: boolean;
  dailyLimitCents: number;
  perOrderLimitCents: number;
  maxUnitsPerListingPerDay: number;
}

/** One shipping service a buyer can pick (Standard, Expedited, an international service). */
export interface ShippingServiceOption {
  id: string;
  name: string;
  /** Price for the requested quantity, in cents. */
  cents: number;
  scope: 'domestic' | 'international';
  costType: 'flat' | 'calculated' | 'free';
  /** Business days to delivery, handling included; null when the seller states none. */
  minDays: number | null;
  maxDays: number | null;
}

/** GET /v1/buyer/catalog/listings/:slug/shipping */
export interface ListingShipping {
  /** The default (cheapest) service's price; null when the seller doesn't ship there. */
  cents: number | null;
  kind: 'free' | 'flat' | 'calculated' | 'standard' | null;
  quantity: number;
  destinationCountry: string;
  shipsToCountry: boolean;
  /**
   * Why not, when `shipsToCountry` is false. `excluded_location` = a rule below
   * country level (state, metro, ZIP, PO box); `outside_ship_area` = outside the
   * seller's ship-to rules in this country; `postal_required` = the answer needs
   * a postal code (pass `zip`).
   */
  noShipReason:
    | 'not_offered'
    | 'excluded'
    | 'not_in_ship_to'
    | 'excluded_location'
    | 'outside_ship_area'
    | 'postal_required'
    | null;
  /** The answer could change with a fuller address ("Ships to parts of the US — enter your ZIP"). */
  partial?: boolean;
  /** A buyer-facing sentence for a refusal. */
  noShipMessage?: string | null;
  services: ShippingServiceOption[];
  defaultServiceId: string | null;
  international: {
    offered: boolean;
    shipsTo: 'worldwide' | string[];
    excludes: string[];
    importChargesNote: boolean;
  };
  /** Show "Import duties and taxes may be charged on delivery." */
  importChargesNote: boolean;
  freeShippingThresholdCents: number | null;
}

/**
 * Import duties, taxes and fees for a listing shipped to a country.
 * `status: 'included'` = charged at checkout, ships DDP (no bill at the door);
 * `'unavailable'` = ships DDU, the carrier or customs may charge on delivery
 * (`notice`); `'none'` = the parcel does not cross a border. US-dollar cents.
 */
export interface LandedCostQuote {
  slug: string;
  destinationCountry: string;
  postalCode: string | null;
  quantity: number;
  currency: 'USD';
  shipsToCountry: boolean;
  /** The cheapest shipping service's price, used for the quote. */
  shippingCents: number | null;
  status: 'included' | 'unavailable' | 'none';
  incoterm: 'DDP' | 'DDU' | null;
  dutiesCents: number;
  taxesCents: number;
  feesCents: number;
  /** duties + taxes + fees. */
  totalCents: number;
  notice: string | null;
}

export interface BuyResult {
  listingSlug: string;
  quantity: number;
  totalCents: number;
  currency: string;
  paymentStatus: string;
  paymentIntentId: string | null;
  orderId: string | null;
  /** What the card was charged in: 'usd' unless `payInCurrency` was honoured. */
  chargeCurrency?: string;
  /** The charge in `chargeCurrency` minor units (cents, or whole yen). */
  chargeAmountMinor?: number;
}

/** Units of each currency per 1 USD (display only — charges are USD). */
export interface FxRates {
  base: 'USD';
  asOf: string | null;
  rates: { [currency: string]: number };
}

export interface SellerTrust {
  memberSince: string | null;
  sales: number;
  rating: { average: number; count: number } | null;
  handlingDays: number | null;
  disputeRatePct: number | null;
  tier: string;
  badges: string[];
  lastActiveDays: number | null;
  summary: string[];
}
