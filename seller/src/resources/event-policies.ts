import type { HttpClient, IdempotencyOpts } from './_shared.js';

/** Who controls the item on that platform, from Crossly's point of view. */
export type EventPolicyOwnership = 'crossly' | 'imported' | 'app_managed' | 'other_tool' | 'untracked';
export type EventPolicyEvent =
  | 'sale'
  | 'listing_ended'
  | 'offer'
  | 'order_cancelled'
  | 'label_ready'
  | 'shipped'
  | 'delivered'
  | 'refunded'
  | 'return_opened'
  | 'payout_sent'
  | 'message';
export type EventPolicyAction =
  | 'ignore'
  | 'notify'
  | 'review'
  | 'record'
  | 'record_and_delist'
  | 'import_and_record'
  | 'mark_ended'
  | 'mark_ended_and_delist'
  | 'import'
  | 'apply'
  | 'apply_and_restock';
export type EventPolicyScope = 'global' | 'platform' | 'app';

export interface EventPolicyRule {
  id: string;
  scope: EventPolicyScope;
  /** Platform id (scope `platform`) or OAuth app id (scope `app`); null for `global`. */
  scopeValue: string | null;
  event: EventPolicyEvent;
  ownership: EventPolicyOwnership;
  action: EventPolicyAction;
  updatedAt: string;
}

export interface EventPolicyDecision {
  /** What is done, after capability fallback (e.g. import_and_record → record where a platform can't import). */
  action: EventPolicyAction;
  /** What the rule or default asked for. */
  requested: EventPolicyAction;
  scope: EventPolicyScope | 'default';
  ruleId: string | null;
  fallbackReason: string | null;
}

export interface EventPolicyMatrix {
  matrix: { event: EventPolicyEvent; ownership: EventPolicyOwnership; allowed: EventPolicyAction[]; effective: EventPolicyDecision }[];
  rules: EventPolicyRule[];
  platforms: { id: string; name: string; kind: 'crossly' | 'api' | 'cookie'; canImportSingle: boolean }[];
  apps: { id: string; name: string }[];
}

export interface EventPolicyDecisionRecord {
  id: string;
  source: 'email' | 'webhook' | 'poller' | 'app_relay' | 'manual';
  sourceRef: string | null;
  platform: string;
  externalId: string | null;
  platformListingId: string | null;
  listingId: string | null;
  event: EventPolicyEvent;
  ownership: EventPolicyOwnership;
  action: EventPolicyAction;
  requestedAction: EventPolicyAction;
  scope: EventPolicyScope | 'default';
  ruleId: string | null;
  outcome: 'done' | 'skipped' | 'failed' | 'review';
  detail: Record<string, unknown>;
  /** The item: its listing's title, else the title the event carried, else null. */
  title: string | null;
  /** A review decision from a webhook, poller or app that confirmDecision can still confirm. */
  canConfirm: boolean;
  createdAt: string;
}

export interface EventPolicyRuleInput {
  scope: EventPolicyScope;
  scopeValue?: string | null;
  event: EventPolicyEvent;
  ownership: EventPolicyOwnership;
  action: EventPolicyAction;
}

/**
 * Event policies: what Crossly does with each detected marketplace event (sale, ended listing, offer, cancellation,
 * label, shipped, delivered, refund, return, payout, message) per who owns the item. Rules are scoped global,
 * per platform or per app; the most specific wins, else the built-in default. Reading the matrix needs
 * `orders:read`, the decision log `activity:read`, writing rules and confirming decisions `orders:write`.
 *
 * @deprecated Event policies are detection rules now: use `client.detectedEvents` (`overview()`, `listSituations()`,
 * `getRule('default.<key>')` + `updateRule('default:<key>', …)`, `listEvents()` for the log). These routes answer
 * with `Deprecation`, `Sunset` (2027-03-01) and successor `Link` headers until then, and are then removed.
 */
export class EventPoliciesResource {
  constructor(private readonly http: HttpClient) {}

  /**
   * The matrix (allowed + effective action per cell), the rules, platforms and connected apps.
   * @deprecated Use detectedEvents.overview().
   */
  get(query: { platform?: string; appId?: string } = {}) {
    return this.http.request<{ data: EventPolicyMatrix }>({ method: 'GET', path: '/v1/event-policies', query });
  }

  /**
   * Set the rule for one cell and scope (replaces the existing one).
   * @deprecated Use detectedEvents.updateRule('default:<key>', choiceCard.body).
   */
  setRule(input: EventPolicyRuleInput) {
    return this.http.request<{ data: EventPolicyRule }>({ method: 'PUT', path: '/v1/event-policies/rules', body: { scopeValue: null, ...input } });
  }

  /**
   * Delete a rule: the cell falls back to the next scope, then the default.
   * @deprecated Use detectedEvents.resetDefaults([key]) or deleteRule(id).
   */
  deleteRule(id: string) {
    return this.http.request<{ data: { id: string; deleted: true } }>({
      method: 'DELETE',
      path: `/v1/event-policies/rules/${encodeURIComponent(id)}`,
    });
  }

  /**
   * The decision log, newest first; pass `pagination.nextCursor` back as `cursor`. Kept 90 days.
   * @deprecated Use detectedEvents.listEvents() (rows from before the update carry legacy: true).
   */
  decisions(
    query: {
      cursor?: string;
      limit?: number;
      event?: EventPolicyEvent;
      ownership?: EventPolicyOwnership;
      platform?: string;
      /** 'review' = decisions still waiting for the seller (confirmed ones drop out). */
      outcome?: 'done' | 'skipped' | 'failed' | 'review';
    } = {},
  ) {
    return this.http.request<{
      data: EventPolicyDecisionRecord[];
      pagination: { limit: number; nextCursor: string | null; hasMore: boolean };
    }>({ method: 'GET', path: '/v1/event-policies/decisions', query });
  }

  /**
   * Confirm a review decision (canConfirm true): the event runs again as confirmed, so a review rule runs the
   * strongest allowed non-review action, once. Returns the decision itself (detail.confirmedAction says what ran);
   * a second confirm is a 409. Needs orders:write.
   * @deprecated Use detectedEvents.confirmEvent(id): it takes this same id (listEvents shows these rows as legacy).
   */
  confirmDecision(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: { decision: EventPolicyDecisionRecord } }>({
      method: 'POST',
      path: `/v1/event-policies/decisions/${encodeURIComponent(id)}/confirm`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
