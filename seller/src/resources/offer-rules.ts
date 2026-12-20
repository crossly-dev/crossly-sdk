import type { HttpClient, IdempotencyOpts, JsonObject } from './_shared.js';

/** Who a rule set offers to: everyone who liked the listing (Poshmark-style) or its watchers (eBay). */
export type OfferRuleMode = 'likers' | 'watchers';
/** The master condition enum; `new` is New with tags. */
export type OfferRuleCondition = 'new' | 'like_new' | 'good' | 'fair' | 'poor' | 'refurbished';

export interface OfferRuleBand {
  fromCents: number;
  /** Exclusive; null = no upper bound (the last band only). */
  toCents: number | null;
  discountPercent: number;
}

export interface OfferRuleConfig {
  bands: OfferRuleBand[];
  /** `original`: the band and the discount use the listing's first recorded price. Default `current`. */
  basis?: 'current' | 'original';
  exclusions?: {
    conditions?: OfferRuleCondition[];
    categories?: string[];
    labels?: string[];
    /** Never offer on a listing live for less than this many hours. */
    listedWithinHours?: number | null;
    skuContains?: string[];
    titleContains?: string[];
  };
  /** Minutes between the like / watch and the offer, 5–180. Default 15. */
  delayMinutes?: number;
  /** Up to two more offers, each `afterHours` after the last (at least the marketplace's minimum) and deeper. */
  followUps?: Array<{ afterHours: number; extraPercent: number }>;
  /** Likers only: discounted shipping on the offer. */
  shippingFree?: boolean;
}

export interface OfferRuleSet {
  id: string;
  platform: string;
  mode: OfferRuleMode;
  name: string;
  active: boolean;
  config: Required<OfferRuleConfig>;
  workflowId: string;
  storefrontId: string | null;
  lastRunAt: string | null;
  runCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface OfferRulePlatform {
  platform: string;
  mode: OfferRuleMode;
  followUpMinHours: number;
  maxDiscountPercent: number;
}

export interface OfferRuleCopyResult {
  platform: string;
  status: 'created' | 'updated' | 'exists' | 'unsupported' | 'invalid';
  ruleSetId: string | null;
  message: string | null;
}

export interface OfferRuleActivityItem {
  runId: string;
  ruleSetId: string;
  platform: string;
  listingId: string | null;
  title: string | null;
  outcome: 'sent' | 'skipped' | 'waiting' | 'failed';
  step: string | null;
  reason: string | null;
  discountPercent: number | null;
  offersSent: number;
  at: string;
}

export interface OfferRuleRunResult {
  conversationId: string;
  listingId?: string;
  platform: string;
  offerCents: number;
  /** `none`: no rule applies, the rule leaves it to the seller, or the marketplace cannot take it (see `reason`). */
  action: 'accept' | 'counter' | 'decline' | 'none';
  counterCents?: number;
  /** The workflow whose automatic-answer step decided it. */
  ruleId?: string;
  reason: string;
  /** Confirmed run only: true when the answer went to the marketplace. */
  sent?: boolean;
}

// ─── Offer rules ────────────────────────────────────────────────────────────
//
// Per marketplace: the price bands an offer to likers / watchers is priced by, the listings never offered, the
// delay and the follow-ups. Each rule set compiles into one workflow (read-only in workflows: change it here).
// Every offer respects the seller's offer floor.

export class OfferRulesResource {
  constructor(private http: HttpClient) {}

  /** Every rule set; `meta.platforms` lists where one can be made and who it offers to there. */
  list() {
    return this.http.request<{ data: OfferRuleSet[]; meta: { platforms: OfferRulePlatform[] } }>({ method: 'GET', path: '/v1/offer-rules' });
  }

  get(id: string) {
    return this.http.request<{ data: OfferRuleSet }>({ method: 'GET', path: `/v1/offer-rules/${encodeURIComponent(id)}` });
  }

  /** 409 `offer_rule_set_exists` when the marketplace already has rules in this store. */
  create(body: { platform: string; name?: string; config: OfferRuleConfig; active?: boolean }, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: OfferRuleSet }>({
      method: 'POST',
      path: '/v1/offer-rules',
      body: body as unknown as JsonObject,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Any field; `config` replaces the whole config. `{ active }` turns the rules on or off. */
  update(id: string, body: { name?: string; config?: OfferRuleConfig; active?: boolean }, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: OfferRuleSet }>({
      method: 'PATCH',
      path: `/v1/offer-rules/${encodeURIComponent(id)}`,
      body: body as unknown as JsonObject,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  delete(id: string) {
    return this.http.request<{ data: { id: string; deleted: true } }>({ method: 'DELETE', path: `/v1/offer-rules/${encodeURIComponent(id)}` });
  }

  /** Copy the config to other marketplaces; each reports created, updated (overwrite), exists, unsupported or invalid. */
  copy(id: string, body: { platforms: string[]; overwrite?: boolean }, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: OfferRuleCopyResult[] }>({
      method: 'POST',
      path: `/v1/offer-rules/${encodeURIComponent(id)}/copy`,
      body: body as unknown as JsonObject,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Newest first: per like / watch, the offer sent or the step and reason it was skipped. */
  activity(opts: { ruleSetId?: string; limit?: number } = {}) {
    return this.http.request<{ data: OfferRuleActivityItem[] }>({
      method: 'GET',
      path: '/v1/offer-rules/activity',
      query: { ruleSetId: opts.ruleSetId, limit: opts.limit },
    });
  }

  /**
   * Run the automatic offer answers on the open incoming offers now. Without `confirm` a preview (nothing is sent);
   * with `confirm: true` the answers go to the marketplaces. The seller's offer floor always applies.
   */
  runNow(body: { confirm?: boolean; conversationIds?: string[] } = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: { preview: boolean; results: OfferRuleRunResult[] } }>({
      method: 'POST',
      path: '/v1/offer-rules/run-now',
      body: body as unknown as JsonObject,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
