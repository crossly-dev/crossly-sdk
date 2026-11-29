import type { HttpClient, JsonObject, StoreOpts } from './_shared.js';
import type { CreatePayoutIdentityLinkResponse } from '../generated/api-types.js';

/**
 * How the shipping figure in an estimate was arrived at.
 *
 * Worth reading before acting on `netCents`: `unknown` means we had no weight
 * and therefore did NOT deduct shipping, so the net is optimistic on any
 * platform where the seller buys their own label.
 */
export type ShippingSource = 'quoted' | 'platform_label' | 'buyer_paid' | 'none' | 'unknown';

export interface NetPayoutEstimate {
  platform: string;
  grossCents: number;
  feeCents: number;
  /** `estimated` from the fee model; `exact` only for a platform-reported fee. */
  feeSource: 'exact' | 'estimated';
  shippingCents: number;
  shippingSource: ShippingSource;
  netCents: number;
  /** Net as a percentage of gross — comparable across price points. */
  takeHomePct: number;
  /**
   * Everything the estimate assumed, in plain language. EMPTY when nothing was
   * assumed, so a non-empty list always means something. Surface these rather
   * than the bare number when a decision rests on it.
   */
  assumptions: string[];
}

export interface PayoutParams {
  /** Total packed ounces. Without it, shipping is not deducted. */
  weightOz?: number;
  /** A known shipping cost in cents — overrides every inference. */
  shippingCents?: number;
  /** Overrides the platform default; use `seller` for free shipping. */
  shippingPaidBy?: 'buyer' | 'seller';
}

// ─── Stripe payout account (Connect) ────────────────────────────────────────

/**
 * `active` is the only status Crossly can pay. `payouts_unavailable`: the
 * account exists, but Stripe offers Crossly no way to transfer to its country
 * yet (anywhere outside the US, Canada, the UK, the EEA and Switzerland), so
 * buyers cannot check out the seller's listings.
 */
export type ConnectPayoutStatus = 'pending' | 'active' | 'restricted' | 'payouts_unavailable';

export interface ConnectAccountView {
  status: ConnectPayoutStatus;
  accountId: string;
  payoutsEnabled: boolean;
  chargesEnabled: boolean;
  transfersActive: boolean;
  detailsSubmitted: boolean;
  /** US accounts only; always false elsewhere. */
  taxReporting1099kReady: boolean;
  /** ISO 3166-1 alpha-2. */
  country: string | null;
  /** `full` (US/CA/UK/EEA/CH) or `recipient` (everywhere else Stripe onboards). */
  agreement: 'full' | 'recipient';
  /** Settlement currency the seller is paid out in (USD, GBP, EUR…). */
  defaultCurrency: string | null;
  payoutsSupported: boolean;
  /** Why the seller can't be paid yet; null when active. */
  message: string | null;
  /** 'store': the store's own payout account · 'owner': the owner's (the default store, or a store that has not connected its own). */
  accountSource?: 'store' | 'owner';
}

export interface ConnectNotStarted {
  status: 'not_started';
  /** The country onboarding would use: storefront ship-from, else US. */
  defaultCountry: string;
  accountSource?: 'store' | 'owner';
}

export type ConnectStatusResponse = { data: ConnectAccountView | ConnectNotStarted };

export interface ConnectOnboardResponse {
  data: {
    /** Stripe-hosted onboarding page; a person completes it. */
    url: string;
    country: string;
    agreement: 'full' | 'recipient';
    payoutsSupported: boolean;
    /** 'store': a non-default store's own account was onboarded · 'owner': the owner's account. */
    accountSource?: 'store' | 'owner';
  };
}

// ─── Wallet (Hub → Payouts) ─────────────────────────────────────────────────

export interface PayoutWalletSchedule {
  interval: 'manual' | 'daily' | 'weekly' | 'monthly';
  delayDays: number | null;
  weeklyAnchor: string | null;
  monthlyAnchor: number | null;
}

export interface PayoutWalletPayout {
  id: string;
  amountCents: number;
  currency: string;
  /** paid | pending | in_transit | canceled | failed */
  status: string;
  /** standard | instant */
  method: string;
  arrivalDate: string;
  createdAt: string;
  failureMessage: string | null;
}

export interface PayoutWalletView {
  connected: true;
  accountId: string;
  /** 'store': the store's own payout account · 'owner': the owner's. */
  accountSource?: 'store' | 'owner';
  status: Omit<ConnectAccountView, 'accountId' | 'payoutsSupported' | 'message'>;
  message: string | null;
  balance: { availableCents: number; pendingCents: number; instantAvailableCents: number; currency: string };
  schedule: PayoutWalletSchedule;
  /** `scheduled` = a payout Stripe already created; `estimated` = from the schedule. */
  nextPayout: { date: string; source: 'scheduled' | 'estimated'; amountCents: number | null } | null;
  /** Instant payout of everything instant-available: fee, net, and why not when unavailable. */
  instant: {
    available: boolean;
    reason: string | null;
    maxCents: number;
    feeCents: number;
    feeLabel: string;
    netCents: number;
  };
  methods: Array<{
    id: string;
    kind: 'bank_account' | 'card';
    label: string;
    last4: string | null;
    currency: string | null;
    isDefault: boolean;
    instantEligible: boolean;
  }>;
  payouts: PayoutWalletPayout[];
  transactions: Array<{
    id: string;
    type: string;
    description: string | null;
    amountCents: number;
    feeCents: number;
    netCents: number;
    currency: string;
    status: string;
    createdAt: string;
    availableOn: string;
  }>;
}

export type PayoutWalletResponse = {
  data: PayoutWalletView | { connected: false; defaultCountry: string; accountSource?: 'store' | 'owner' };
};
export interface PayoutCreateResponse {
  data: { payout: PayoutWalletPayout; feeCents: number };
}
export interface PayoutScheduleResponse {
  data: { schedule: PayoutWalletSchedule };
}

// ─── Payout identity (Stripe Connect's own verification) ────────────────────

/** One plain-words line of what Stripe needs: `keys` are Stripe's requirement keys it stands for. */
export interface PayoutRequirementLine {
  keys: string[];
  label: string;
}

/** GET /v1/payouts/identity. */
export interface PayoutIdentity {
  status: 'not_started' | 'pending' | 'action_required' | 'verified' | 'restricted';
  hasAccount: boolean;
  accountSource: 'store' | 'owner' | null;
  detailsSubmitted: boolean;
  payoutsEnabled: boolean;
  chargesEnabled: boolean;
  dueNow: PayoutRequirementLine[];
  dueLater: PayoutRequirementLine[];
  inReview: PayoutRequirementLine[];
  pastDue: string[];
  currentlyDue: string[];
  eventuallyDue: string[];
  pendingVerification: string[];
  errors: Array<{ requirement: string; label: string; code: string; reason: string }>;
  disabledReason: string | null;
  disabledReasonText: string | null;
  currentDeadline: string | null;
  syncedAt: string | null;
}
export interface PayoutIdentityResponse {
  data: PayoutIdentity;
}
export type PayoutIdentityLinkResponse = CreatePayoutIdentityLinkResponse;

// ─── Net payout (fees + shipping → what you actually keep) ──────────────────

export class PayoutResource {
  constructor(private http: HttpClient) {}

  /** What one platform nets at a price. Envelope: `{ data }`. */
  estimate(params: { platform: string; priceCents: number } & PayoutParams) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/payout/estimate',
      query: params,
    });
  }

  /**
   * Rank platforms by what they net. Omit `platforms` to compare the ones the
   * seller is actually connected to — a ranking that includes marketplaces
   * they cannot list on is advice they cannot take.
   */
  compare(params: { priceCents: number; platforms?: string[] } & PayoutParams) {
    const { platforms, ...rest } = params;
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/payout/compare',
      query: { ...rest, ...(platforms ? { platforms: platforms.join(',') } : {}) },
    });
  }

  /**
   * The gross price needed to clear a target net.
   *
   * The inverse of `estimate`, and what a payout floor has to become before
   * any pricing rule can act on it: "never net less than $40" is a different
   * gross on every platform.
   */
  grossForNet(params: { platform: string; netCents: number } & PayoutParams) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/payout/gross-for-net',
      query: params,
    });
  }

  /**
   * The store's Stripe payout account: status, country, agreement, payout currency,
   * and `accountSource` ('store' = the store's own account, 'owner' = the owner's,
   * which a store pays out to until it connects its own). Requires `accounts:read`.
   * `opts.storefrontId` picks the store (default: the client's store, else the default store).
   */
  connectStatus(opts: StoreOpts = {}) {
    return this.http.request<ConnectStatusResponse>({
      method: 'GET',
      path: '/v1/payout/connect',
      storefrontId: opts.storefrontId,
    });
  }

  /**
   * Start or resume payout-account onboarding; returns a Stripe-hosted URL a
   * person completes. `country` (ISO alpha-2) defaults to the storefront
   * ship-from country, then US, and is fixed once the account exists (409
   * `connect_country_mismatch`); 422 `connect_country_unsupported` where
   * Stripe can't onboard. Requires `payouts:write` (never grantable to a
   * third-party app).
   */
  connectOnboard(params: { country?: string } = {}, opts: StoreOpts = {}) {
    return this.http.request<ConnectOnboardResponse>({
      method: 'POST',
      path: '/v1/payout/connect/onboard',
      body: params,
      storefrontId: opts.storefrontId,
    });
  }

  /**
   * Stripe's verification (KYC) of the store's payout account: status, what Stripe needs now / later / is checking
   * (plain-words lines), its errors, and payoutsEnabled (the only payout gate). Cached up to 60 s; `fresh: true`
   * asks Stripe now. Requires `accounts:read`.
   */
  identity(params: { fresh?: boolean } = {}, opts: StoreOpts = {}) {
    return this.http.request<PayoutIdentityResponse>({
      method: 'GET',
      path: '/v1/payouts/identity',
      query: params.fresh ? { fresh: '1' } : undefined,
      storefrontId: opts.storefrontId,
    });
  }

  /**
   * "Continue with Stripe": a one-time Stripe-hosted link a PERSON completes to give Stripe what it needs. Creates
   * the payout account first when there is none (`country`, default the ship-from country). Requires `payouts:write`.
   */
  identityLink(params: { country?: string } = {}, opts: StoreOpts = {}) {
    return this.http.request<PayoutIdentityLinkResponse>({
      method: 'POST',
      path: '/v1/payouts/identity/link',
      body: params,
      storefrontId: opts.storefrontId,
    });
  }

  /** Balances, schedule, next payout, instant-payout quote, payout methods, payouts and transactions. Requires `accounts:read`. */
  wallet(opts: StoreOpts = {}) {
    return this.http.request<PayoutWalletResponse>({
      method: 'GET',
      path: '/v1/payout/wallet',
      storefrontId: opts.storefrontId,
    });
  }

  /**
   * Pay out now. `instant` reaches an eligible debit card / bank in minutes for
   * a fee (see `wallet().instant`); `standard` is free and only for a manual
   * schedule. `amountCents` defaults to everything eligible. Pass
   * `idempotencyKey` so a retry is the same payout. Requires `payouts:write`.
   */
  createPayout(
    params: { method: 'instant' | 'standard'; amountCents?: number; destination?: string; idempotencyKey?: string },
    opts: StoreOpts = {},
  ) {
    return this.http.request<PayoutCreateResponse>({
      method: 'POST',
      path: '/v1/payout/payouts',
      body: params,
      storefrontId: opts.storefrontId,
    });
  }

  /** Change the automatic payout schedule. Requires `payouts:write`. */
  setSchedule(
    params: { interval: 'manual' | 'daily' | 'weekly' | 'monthly'; weeklyAnchor?: string; monthlyAnchor?: number },
    opts: StoreOpts = {},
  ) {
    return this.http.request<PayoutScheduleResponse>({
      method: 'PUT',
      path: '/v1/payout/schedule',
      body: params,
      storefrontId: opts.storefrontId,
    });
  }
}
