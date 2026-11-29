/**
 * Location-rule and geo reference types: where a shipping policy ships, US
 * metro areas, postal lookups and the location check.
 *
 * Mirrors `@crosslister/shared` geo/location-rules*.ts (the SDK has no
 * workspace dependencies, so the shapes are restated here). Exported from the
 * package entry through public-exports.ts.
 */

/** US groups a rule can name. US_TERRITORIES = PR, GU, VI, AS, MP, UM; US_MILITARY = AA, AE, AP. */
export type UsGroup = 'US_AK_HI' | 'US_TERRITORIES' | 'US_MILITARY' | 'US_CONTIGUOUS';

/**
 * One ship-to rule. Country and state codes are ISO (US territories are
 * `{ kind: 'state', country: 'US', state: 'PR' }`). Metro codes are a 3-digit
 * CSA or a 5-digit CBSA (see `reference.metros`).
 */
export type LocationRule =
  | { kind: 'country'; country: string }
  | { kind: 'state'; country: string; state: string }
  | { kind: 'group'; group: UsGroup }
  | { kind: 'metro'; level: 'cbsa' | 'csa'; code: string; label?: string }
  | { kind: 'postal'; country: string; match: 'exact' | 'prefix'; value: string }
  | { kind: 'postal'; country: string; match: 'range'; from: string; to: string }
  | { kind: 'address_class'; class: 'po_box' };

/**
 * Where a shipping policy ships. The most specific matching rule wins (postal
 * over metro over state over group over country); on a tie, exclude wins; a
 * `po_box` exclude always wins. An empty `include` list ships everywhere the
 * policy otherwise reaches.
 */
export interface LocationRules {
  version: 1;
  include: LocationRule[];
  exclude: LocationRule[];
  /** A marketplace that cannot express a rule: send the closest safe scope, or do not publish there. */
  onUnsupported: 'closest' | 'block';
  /** `legacy` = converted from the older international fields and never edited; absent = written by a person. */
  source?: 'seller' | 'legacy';
}

/** One US metro area from `reference.metros`. */
export interface Metro {
  level: 'csa' | 'cbsa';
  code: string;
  title: string;
  states: string[];
  zipCount: number;
}

/** Response of `reference.metros()`. */
export interface MetroList {
  data: Metro[];
  meta: { datasetAvailable: boolean };
}

/** `known` = the ZIP is mapped; `unmapped` = a ZIP with no metro mapping (it matches no metro rule); `no_zip` = nothing to look up. */
export type MetroStatus = 'known' | 'unmapped' | 'no_zip';

/** Response of `reference.postal(country, code)`. */
export interface PostalLookup {
  country: string;
  postal: string;
  valid: boolean;
  state?: string;
  countyFips?: string;
  cbsa?: string;
  cbsaTitle?: string;
  csa?: string;
  csaTitle?: string;
  territory?: string;
  metroStatus: MetroStatus;
}

/** An address for the location check. State and ZIP sharpen the answer; country is required. */
export interface LocationCheckAddress {
  country: string;
  state?: string | null;
  zip?: string | null;
  street1?: string | null;
  street2?: string | null;
}

/** Body of `policyPresets.checkLocation`. `policy` (a draft) or `presetId`; neither = your default. */
export interface LocationCheckRequest {
  presetId?: string;
  policy?: Record<string, unknown>;
  address: LocationCheckAddress;
  /** A ship-together hub: includes are checked there, excludes there and at `address`. */
  consolidateVia?: LocationCheckAddress;
}

/** Why a destination gets no shipping. */
export type LocationNoShipReason =
  | 'embargoed'
  | 'listing_restricted'
  | 'not_offered'
  | 'excluded'
  | 'not_in_ship_to'
  | 'excluded_location'
  | 'outside_ship_area'
  | 'postal_required';

/** The address as the rules saw it. */
export interface LocationFacts {
  country: string;
  state?: string;
  territory?: string;
  postalCompact?: string;
  zip5?: string;
  cbsa?: string;
  csa?: string;
  metroStatus: MetroStatus;
  isPoBox: boolean;
  complete: boolean;
}

/** Response of `policyPresets.checkLocation`. */
export interface LocationCheckResult {
  ships: boolean;
  reason?: LocationNoShipReason;
  stage?: 'buyer' | 'hub';
  message?: string;
  rule?: LocationRule;
  /** A fuller address (state, ZIP) could change the answer. */
  partial: boolean;
  metroUnmapped?: boolean;
  facts: LocationFacts;
  hubFacts?: LocationFacts;
  /** The services a buyer there could pick; money is integer CENTS. */
  services: Array<Record<string, unknown>>;
  policySource: 'draft' | 'preset' | 'default';
}

/** One eBay / Etsy account in `policyPresets.management.list()`. */
export interface PolicyManagementAccount {
  connectionId: string;
  platform: 'ebay' | 'etsy';
  label: string;
  marketplaceId?: string;
  eligible: boolean;
  ineligibleReason?: 'ebay_non_us' | 'inactive';
  managed: boolean;
  notes: unknown[];
}

/** Response of `policyPresets.management.list()`. */
export interface PolicyManagementList {
  data: PolicyManagementAccount[];
}
