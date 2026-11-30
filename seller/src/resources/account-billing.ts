import type { HttpClient, IdempotencyOpts, JsonObject, StoreOpts } from './_shared.js';
import type { CreateBillingUpgradeRequest } from '../generated/api-types.js';

/**
 * Billing (spec SC3): every store has its own plan, usage counters, limits and invoices. The store is
 * `opts.storefrontId` (sent as `X-Storefront-Id`); omitted, the client's `storefrontId`, else the account's default
 * store. A plan that covers several stores (a grandfathered subscription) shares its limits across them: `pooled`
 * is then true and `used` is the sum across those stores.
 *
 * Reached as `client.account.billing`; the older `client.account.listPlans()` / `listAppAllowances()` /
 * `upgradePlan()` call the same methods.
 */

export type BillingTier = 'free' | 'starter' | 'pro' | 'business' | 'scale';
export type BillingUsageKey =
  | 'itemsPerMonth'
  | 'crosspostsPerMonth'
  | 'automationRules'
  | 'aiEnhancements'
  | 'visionCallsPerMonth'
  | 'accounts';
export type BillingInvoiceStatus = 'draft' | 'open' | 'paid' | 'uncollectible' | 'void';

export interface BillingUsageLimit {
  key: BillingUsageKey;
  label: string;
  used: number;
  /** null = no cap. */
  limit: number | null;
  atLimit: boolean;
  overLimit: boolean;
  /** The cheapest plan that raises this limit, or null. */
  upgradeTier: string | null;
  /** ISO 8601: when a monthly count starts again; null for a standing count. */
  resetsAt: string | null;
}

export interface BillingUsage {
  storefrontId: string;
  tier: BillingTier;
  status: string;
  interval: 'month' | 'year' | null;
  grandfathered: boolean;
  pooled: boolean;
  /** How many stores share this plan's limits (1 for a store on its own plan or on Free). */
  coveredStoreCount: number;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  limits: BillingUsageLimit[];
}
export type BillingUsageResponse = { data: BillingUsage };

export interface BillingInvoice {
  /** The Stripe invoice id. */
  id: string;
  number: string | null;
  status: BillingInvoiceStatus;
  /** Integer cents in `currency`. */
  amountCents: number;
  currency: string;
  /** ISO 8601. */
  created: string;
  hostedUrl: string | null;
  pdfUrl: string | null;
}
export type BillingInvoicesResponse = { data: BillingInvoice[]; meta: { nextCursor: string | null } };

export interface BillingInvoiceFilters {
  status?: BillingInvoiceStatus;
  /** YYYY-MM-DD, inclusive, UTC. */
  from?: string;
  /** YYYY-MM-DD, inclusive, UTC. */
  to?: string;
  /** Amount bounds in cents. */
  min?: number;
  max?: number;
  /** Part of the invoice number. */
  q?: string;
  /** `meta.nextCursor` of the previous page. */
  cursor?: string;
  /** 1-100, default 25. */
  limit?: number;
}

/**
 * What a store does at 100% of a monthly plan limit. `notify`: the 75% / 90% / 100% notices and the
 * `billing.usage_threshold` webhook only (the default). `pause_low_priority`: also hold workflows tagged
 * `low-priority` until the count resets or the limit goes up.
 */
export type BillingUsageAtLimit = 'notify' | 'pause_low_priority';

export interface BillingUsagePolicy {
  storefrontId: string;
  atLimit: BillingUsageAtLimit;
  /** ISO 8601, while the store's low-priority workflows are held; null otherwise. */
  pausedUntil: string | null;
  /** The limit whose 100% caused the hold. */
  pausedBy: BillingUsageKey | null;
}
export type BillingUsagePolicyResponse = { data: BillingUsagePolicy };

export type UpgradePlanBody = CreateBillingUpgradeRequest;

export class AccountBillingResource {
  /** The store's plan invoices (`billing:write`, or a teammate's billing grant on that store). */
  readonly invoices: {
    list: (filters?: BillingInvoiceFilters, opts?: StoreOpts) => Promise<BillingInvoicesResponse>;
  };

  constructor(private http: HttpClient) {
    this.invoices = { list: (filters, opts) => this.listInvoices(filters, opts) };
  }

  /**
   * The plans with their prices (the Stripe Prices checkout charges, whole
   * USD), limits (null = no cap) and feature bullets. No scope needed.
   */
  listPlans() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/billing/plans' });
  }

  /**
   * Your listing allowances: for each OAuth app staff granted one, how many listings you hold through it
   * (`used` of `limit`, counted apart from your plan's monthly items) and the platforms it is scoped to.
   * Requires `inventory:read`.
   */
  listAppAllowances() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/billing/app-allowances' });
  }

  /**
   * The store's plan and every metered limit, used of limit (items and crossposts this month, automation rules,
   * AI enhancements, photo scans, marketplace accounts). Requires `inventory:read`, and a teammate's token a
   * billing grant on that store.
   */
  usage(opts: StoreOpts = {}) {
    return this.http.request<BillingUsageResponse>({
      method: 'GET',
      path: '/v1/billing/usage',
      storefrontId: opts.storefrontId,
    });
  }

  /** What the store does at 100% of a monthly limit, and whether its low-priority workflows are held now. Requires `inventory:read`. */
  usagePolicy(opts: StoreOpts = {}) {
    return this.http.request<BillingUsagePolicyResponse>({
      method: 'GET',
      path: '/v1/billing/usage-policy',
      storefrontId: opts.storefrontId,
    });
  }

  /**
   * Set what the store does at 100% of a monthly limit. Requires `billing:write` (a teammate: a billing grant on that
   * store). Moves no money. `notify` releases a hold at once.
   */
  setUsagePolicy(body: { atLimit: BillingUsageAtLimit }, opts: StoreOpts = {}) {
    return this.http.request<BillingUsagePolicyResponse>({
      method: 'PUT',
      path: '/v1/billing/usage-policy',
      body,
      storefrontId: opts.storefrontId,
    });
  }

  /** One page of the store's plan invoices, newest first. Page on with `meta.nextCursor` (null = the last page). */
  listInvoices(filters: BillingInvoiceFilters = {}, opts: StoreOpts = {}) {
    return this.http.request<BillingInvoicesResponse>({
      method: 'GET',
      path: '/v1/billing/invoices',
      query: { ...filters },
      storefrontId: opts.storefrontId,
    });
  }

  /**
   * Start an upgrade of the store's plan. Requires `billing:write` (a teammate: a billing grant on that store).
   *
   * Returns `data.checkoutUrl`, a Stripe Checkout link. NOTHING is charged by
   * this call and `data.charged` is always false; a person completes the
   * payment in Stripe's own UI. A token that could charge a card on its own is
   * the failure this shape exists to prevent.
   *
   * Upgrade only. Downgrades and cancellation are not available to a token at
   * all and stay with the account owner, and a team member's spending cap is
   * enforced server-side. A store already on a plan answers 409 (change it in
   * Billing); a store sharing a grandfathered plan can pass `separate: true`.
   */
  upgradePlan(body: UpgradePlanBody, opts: IdempotencyOpts & StoreOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/billing/upgrade',
      body,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }
}
