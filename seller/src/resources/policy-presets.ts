import type { HttpClient, IdempotencyOpts, JsonObject, StoreOpts } from './_shared.js';
import type {
  LocationCheckRequest,
  LocationCheckResult,
  PolicyManagementAccount,
  PolicyManagementList,
} from './geo-types.js';

/** `pricing` = a Pricing policy (what the old price rules became): it prices marketplaces, listings never pick it. */
export type PolicyPresetKind = 'return' | 'shipping' | 'payment' | 'pricing';

// ─── Typed bodies (the checkout terms, 1119). Every field below is optional; the server validates. ──────────

/** Same-day local courier. */
export interface PolicyCourierTerms {
  enabled: boolean;
  radiusMiles?: number | null;
  feeCents?: number | null;
  /** 'HH:MM', the seller's local clock. */
  cutoffLocal?: string | null;
}

/** The shipping-body fields this SDK types (the rest of the body is kept as sent). */
export interface ShippingPolicyBody {
  handlingTimeDays?: number;
  domestic?: {
    costType?: 'flat' | 'calculated' | 'free';
    flatRateCents?: number;
    /** Free shipping when the cart subtotal with you reaches this (cents); null = off. Was storefront freeShippingThresholdCents. */
    freeOverCents?: number | null;
    [key: string]: unknown;
  };
  /** Was storefront offersLocalPickup. */
  localPickup?: boolean;
  pickupInstructions?: string | null;
  /** Was storefront localCourierEnabled. */
  courier?: PolicyCourierTerms;
  /** Wholesale LTL freight. */
  freight?: { enabled: boolean; palletThresholdLbs?: number | null; quoteOnly?: boolean };
  [key: string]: unknown;
}

export type PolicyProtection =
  | 'authenticity_guarantee'
  | 'as_described'
  | 'safe_packaging'
  | 'fast_dispatch'
  | 'insured_shipping'
  | 'smoke_free'
  | 'pet_free'
  | (string & {});

export interface ReturnPolicyBody {
  returnsAccepted?: boolean;
  returnPeriodDays?: 14 | 30 | 60 | 180;
  /** Was storefront sellerProtections. */
  protections?: PolicyProtection[];
  /** Ask buyers to photograph the parcel on arrival (1-168 h, default 48). Was storefront requestArrivalCondition. */
  arrivalCondition?: { required: boolean; windowHours?: number };
  tradeTerms?: { defectiveOnly?: boolean; restockFeeBps?: number | null; claimWindowDays?: number | null };
  [key: string]: unknown;
}

export type PolicyPaymentMethod =
  'card' | 'wallet' | 'cbx' | 'bucks' | 'ach' | 'on_account' | 'cash_pickup' | (string & {});

export interface PaymentPolicyBody {
  immediatePayRequired?: boolean;
  /** `on_account` requires `invoice`. */
  acceptedMethods?: PolicyPaymentMethod[];
  /** Cannot be allowed with immediatePayRequired. Was storefront acceptsLayaway. */
  layaway?: { allowed: boolean; depositBps?: number; weeks?: number };
  deposit?: { requiredBps?: number | null };
  invoice?: {
    netDays?: 0 | 7 | 15 | 30 | 45 | 60 | 90;
    earlyPayDiscountBps?: number | null;
    earlyPayDays?: number | null;
    lateFeeBps?: number | null;
  };
  [key: string]: unknown;
}

export type PricingPolicyRounding = 'none' | '99' | '95' | 'whole';

/** How a Pricing policy moves the main price (each field optional; the server validates). */
export interface PricingPolicyAdjust {
  /** +10 = 10 % markup, -5 = 5 % markdown. */
  adjustPercent?: number | null;
  /** Added after the percent, in the output currency. */
  adjustFixed?: number | null;
  rounding?: PricingPolicyRounding;
  /** Floor and ceiling in the output currency; the floor wins a conflict. */
  minPrice?: number | null;
  maxPrice?: number | null;
  /** ISO 4217; null = the listing's own currency. */
  targetCurrency?: string | null;
  /** Percent added on top of the daily rate when converting. */
  fxBufferPercent?: number;
}

/** A `pricing` preset's body. */
export interface PricingPolicyBody extends PricingPolicyAdjust {
  /** Off = prices nothing. Absent = on. */
  enabled?: boolean;
  /** False = only `categories` price; listings outside them are untouched. Absent = true. */
  baseApplies?: boolean;
  /** Per-category overrides ("Women > Shoes", a case-insensitive prefix), each with its own fields. */
  categories?: Array<PricingPolicyAdjust & { categoryPrefix: string }>;
}

export type PolicyBody = ShippingPolicyBody | ReturnPolicyBody | PaymentPolicyBody | PricingPolicyBody;

export interface PolicyPreset {
  id: string;
  userId: string;
  kind: PolicyPresetKind;
  name: string;
  isDefault: boolean;
  /** The policy payload — the shape depends on `kind`; read it as ShippingPolicyBody / ReturnPolicyBody / PaymentPolicyBody. */
  policy: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

/** One row of `policyPresets.list()`: the preset plus its summary and usage. */
export interface PolicyPresetListRow extends PolicyPreset {
  /** One readable line (the shared summarizePolicy). */
  summary: string;
  /** The body is missing something buyers need; a default keeps showing its last complete version. */
  incomplete: boolean;
  /** How many listings name this preset. */
  listingCount: number;
  revision?: number;
}

/** A default the policy migration demoted whose kind still has no default — set it as default again to restore it. */
export interface PolicyMigrationNotice {
  kind: PolicyPresetKind;
  presetId: string;
  presetName: string;
}

export interface PolicyPresetList {
  data: PolicyPresetListRow[];
  meta: { migrationNotices: PolicyMigrationNotice[] };
}

/** One kind's presets plus its default (`GET /v1/policies`). */
export interface PolicyKindSet {
  defaultPresetId: string | null;
  presets: PolicyPresetListRow[];
}

/** Response of `policyPresets.grouped()`. */
export interface PolicySet {
  shipping: PolicyKindSet;
  return: PolicyKindSet;
  payment: PolicyKindSet;
}

export interface PolicyPresetCreate {
  kind: PolicyPresetKind;
  name: string;
  /** Omitted = a copy of the kind's current default (else its starter body). */
  policy?: PolicyBody;
  /** Not allowed for `pricing`. */
  isDefault?: boolean;
}

export interface PolicyPresetUpdate {
  name?: string;
  policy?: PolicyBody;
  isDefault?: boolean;
}

/** One live option a policy field picker offers (GET …/policy-management/:connectionId/options/:source). */
export interface PolicyPlatformOption {
  id: string;
  name: string;
  detail?: string;
}

// ─── Where a policy applies (per platform account) ─────────────────────────

/**
 * `push` = Crossly sends this policy, mapped to the closest thing the marketplace has; `marketplace` = Crossly
 * leaves the marketplace's own setting alone (eBay: optionally one of the account's business policies); `off` =
 * don't apply (pricing only).
 */
export type PolicyApplicationMode = 'push' | 'marketplace' | 'off';

/** A connected account a policy can apply to (`policyPresets.accounts()`). */
export interface PolicyAccount {
  platform: string;
  platformName: string;
  /** Cookie-track account slot; null for an API-track account (see connectionId). */
  accountSlot: number | null;
  /** API-track account (platform_connections id). */
  connectionId: string | null;
  label: string;
  managedPlatform: boolean;
  /** True where the account's own policies can be picked (`marketplacePolicyId`): eBay. */
  listsMarketplacePolicies: boolean;
}

/** A stored "where it applies" row. */
export interface PolicyApplication {
  id?: string;
  presetId: string | null;
  kind: PolicyPresetKind;
  platform: string;
  accountSlot: number | null;
  connectionId: string | null;
  mode: PolicyApplicationMode;
  isDefault: boolean;
  marketplacePolicyId: string | null;
  marketplacePolicyName: string | null;
}

/** What a marketplace receives for one policy field. */
export interface PolicyTranslationRow {
  field: string;
  label: string;
  value: string;
  /** sent | its own setting | enforced at Crossly checkout | not sent. */
  how: 'sent' | 'own_setting' | 'checkout' | 'not_sent';
  note: string;
}

/** One account on a policy's detail: its row (if any), what happens now, and the field-by-field translation. */
export interface PolicyAccountApplication {
  account: PolicyAccount;
  row: PolicyApplication | null;
  resolved: {
    mode: PolicyApplicationMode;
    marketplacePolicyId: string | null;
    marketplacePolicyName: string | null;
    /** Which rule decided: this policy's own row, the account fallback, or the built-in answer. */
    source: 'preset' | 'fallback' | 'none';
  };
  /** This policy is the account's default for its kind. */
  isDefault: boolean;
  /** Another policy that is the account's default, if any. */
  otherDefaultId: string | null;
  translation: PolicyTranslationRow[];
}

export interface PolicyHistoryEntry {
  id: string;
  action: 'created' | 'updated' | 'renamed' | 'default' | 'applications' | 'duplicated' | 'imported' | (string & {});
  revision: number;
  name: string;
  policy: Record<string, unknown>;
  summary: string | null;
  actorUserId: string | null;
  at: string;
}

/** `policyPresets.get(id)`: the policy, its use, where it applies per account, and its history. */
export interface PolicyPresetDetail {
  preset: PolicyPresetListRow;
  kind: PolicyPresetKind;
  listingCount: number;
  applications: PolicyAccountApplication[];
  history: PolicyHistoryEntry[];
}

/** One row of `setApplications`. A listing kind rejects `off`; `pricing` rejects `isDefault` and ignores connectionId. */
export interface PolicyApplicationInput {
  platform: string;
  accountSlot?: number | null;
  connectionId?: string | null;
  mode: PolicyApplicationMode;
  isDefault?: boolean;
  /** eBay with mode `marketplace` only. */
  marketplacePolicyId?: string | null;
  marketplacePolicyName?: string | null;
}

// ─── Policy presets (reusable return/shipping/payment/pricing policies) ─────

/**
 * Whether Crossly may overwrite an eBay / Etsy account's own policies with your
 * default presets. Off (the default), Crossly never touches a Seller Hub policy
 * or an Etsy shipping profile it did not create. eBay is eligible on EBAY_US only.
 */
export class PolicyManagementResource {
  constructor(private http: HttpClient) {}

  /** Every connected eBay and Etsy account with `eligible`, `managed` and sync `notes`. */
  list() {
    return this.http.request<PolicyManagementList>({
      method: 'GET',
      path: '/v1/connections/policy-management',
    });
  }
  /** Turn management on (queues a sync now; 409 when ineligible) or off. */
  set(connectionId: string, managed: boolean, opts: IdempotencyOpts = {}) {
    return this.http.request<PolicyManagementAccount>({
      method: 'PUT',
      path: `/v1/connections/policy-management/${encodeURIComponent(connectionId)}`,
      body: { managed },
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * The live choices a marketplace policy field offers for one managed connection (a preset's `platformFields`
   * picker), e.g. `options(connectionId, 'delivery-methods')` for Allegro. `source` is the field's `optionsSource`;
   * an unknown connection or source is a 404.
   */
  options(connectionId: string, source: string) {
    return this.http.request<{ data: PolicyPlatformOption[] }>({
      method: 'GET',
      path: `/v1/connections/policy-management/${encodeURIComponent(connectionId)}/options/${encodeURIComponent(source)}`,
    });
  }
}

/**
 * Policy presets are per store (X-Storefront-Id): `opts.storefrontId` names the store, else the client's store, else the
 * default store. Another store lists the default store's presets too, as `inherited` (read-only there: an edit is a
 * 409 `policy_inherited`, duplicate it for a store copy); `isDefault` there is the store's own pick.
 */
export class PolicyPresetsResource {
  /** "Manage my eBay / Etsy policies from Crossly" — the per-account opt-in. */
  readonly management: PolicyManagementResource;

  constructor(private http: HttpClient) {
    this.management = new PolicyManagementResource(http);
  }

  /**
   * List policy presets, optionally filtered by `kind`. Envelope: `{ data, meta }` — the canonical /v1
   * collection shape; `meta.migrationNotices` are the defaults the policy migration demoted.
   */
  list(params: { kind?: PolicyPresetKind } = {}, opts: StoreOpts = {}) {
    return this.http.request<PolicyPresetList>({
      method: 'GET',
      path: '/v1/policy-presets',
      query: params,
      storefrontId: opts.storefrontId,
    });
  }
  /**
   * Presets grouped by kind with each kind's `defaultPresetId` — the ids a listing takes as
   * `policies.{shippingPresetId,returnPresetId,paymentPresetId}` (a kind left out uses the default).
   */
  grouped(opts: StoreOpts = {}) {
    return this.http.request<PolicySet>({ method: 'GET', path: '/v1/policies', storefrontId: opts.storefrontId });
  }
  /** One policy in full: the row, how many listings use it, where it applies per account, and its history. */
  get(id: string, opts: StoreOpts = {}) {
    return this.http.request<PolicyPresetDetail>({
      method: 'GET',
      path: `/v1/policy-presets/${encodeURIComponent(id)}`,
      storefrontId: opts.storefrontId,
    });
  }
  /** Every connected account a policy can apply to. */
  accounts() {
    return this.http.request<{ data: PolicyAccount[] }>({ method: 'GET', path: '/v1/policy-presets/accounts' });
  }
  /**
   * Set where a policy applies, per account (up to 200 rows). Returns the updated detail. A second pricing policy
   * on the same platform / account / category scope is a 409 with `details.conflictPresetId`.
   */
  setApplications(
    id: string,
    body: { applications: PolicyApplicationInput[] },
    opts: StoreOpts & IdempotencyOpts = {},
  ) {
    return this.http.request<PolicyPresetDetail>({
      method: 'PUT',
      path: `/v1/policy-presets/${encodeURIComponent(id)}/applications`,
      body,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }
  /** Copy a policy (never as the default); 201 with the new preset. */
  duplicate(id: string, opts: StoreOpts & IdempotencyOpts = {}) {
    return this.http.request<PolicyPreset>({
      method: 'POST',
      path: `/v1/policy-presets/${encodeURIComponent(id)}/duplicate`,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }
  create(body: PolicyPresetCreate, opts: StoreOpts & IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/policy-presets',
      body,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }
  update(id: string, body: PolicyPresetUpdate, opts: StoreOpts & IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PATCH',
      path: `/v1/policy-presets/${encodeURIComponent(id)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }
  /**
   * Would a shipping policy ship to an address? Pass an unsaved `policy` draft or
   * a `presetId` (neither checks your default), plus `consolidateVia` for a
   * ship-together hub. A refusal carries `reason`, `stage`, `message` and the
   * deciding `rule`; `partial` means a fuller address could change the answer.
   */
  checkLocation(body: LocationCheckRequest) {
    return this.http.request<LocationCheckResult>({
      method: 'POST',
      path: '/v1/geo/location-check',
      body,
    });
  }
  delete(id: string, opts: StoreOpts & IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/policy-presets/${encodeURIComponent(id)}`,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }
}
