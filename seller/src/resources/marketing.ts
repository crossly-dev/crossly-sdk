import type { HttpClient } from './_shared.js';

/**
 * Store marketing audiences (/v1/marketing; Hub → Marketing → Audiences): the store's email list and its segments.
 * Reading needs `customers:read`, writing `customers:write`. `storefrontId` picks the store (default store when
 * omitted). Adding or importing addresses needs `attested: true`: the people agreed to get the store's emails.
 */

export type MarketingSubscriberSource = 'site_newsletter' | 'site_popup' | 'site_footer' | 'checkout' | 'live' | 'lookbook' | 'import' | 'manual';

export interface MarketingSubscriber {
  id: string;
  email: string;
  name: string | null;
  source: MarketingSubscriberSource;
  status: 'subscribed' | 'unsubscribed';
  tags: string[];
  buyerId: string | null;
  consentAt: string | null;
  unsubscribedAt: string | null;
  createdAt: string;
}

export interface MarketingSubscriberListQuery {
  q?: string;
  source?: MarketingSubscriberSource;
  status?: 'subscribed' | 'unsubscribed' | 'all';
  tag?: string;
  sort?: 'newest' | 'oldest' | 'email';
  page?: number;
  pageSize?: number;
}

export interface MarketingSubscriberImportResult {
  added: number;
  updated: number;
  skipped: Array<{ row: number; email: string; reason: 'invalid_email' | 'duplicate' | 'unsubscribed' }>;
}

export type MarketingSegmentField =
  | 'orders_count'
  | 'total_spent_cents'
  | 'last_order_days'
  | 'loyalty_tier'
  | 'watched_not_bought'
  | 'bought_category'
  | 'bought_brand'
  | 'subscriber_source'
  | 'subscribed'
  | 'subscriber_tag'
  | 'store_credit_cents'
  | 'rental_customer'
  | 'wholesale_buyer';

export interface MarketingSegmentCondition {
  field: MarketingSegmentField;
  op: 'gte' | 'lte' | 'eq' | 'is' | 'in' | 'not_in';
  value: number | boolean | string[];
}

export interface MarketingSegmentRules {
  match?: 'all' | 'any';
  conditions?: MarketingSegmentCondition[];
  includeHandles?: string[];
  includeEmails?: string[];
}

export interface MarketingSegment {
  id: string;
  name: string;
  rules: Required<MarketingSegmentRules>;
  memberCount: number | null;
  countedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MarketingSegmentPreview {
  count: number;
  subscribedCount: number;
  sample: Array<{ handle: string | null; email: string | null; name: string | null; subscribed: boolean }>;
  truncated: boolean;
}

type Store = { storefrontId?: string };
type List<T> = { data: T[]; meta: { total: number; page?: number; pageSize?: number } };

export class MarketingResource {
  constructor(private http: HttpClient) {}

  // ── Subscribers ────────────────────────────────────────────────────
  listSubscribers(query: MarketingSubscriberListQuery = {}, opts: Store = {}) {
    return this.http.request<List<MarketingSubscriber>>({ method: 'GET', path: '/v1/marketing/subscribers', query, storefrontId: opts.storefrontId });
  }
  addSubscriber(input: { email: string; name?: string | null; tags?: string[]; attested: true }, opts: Store = {}) {
    return this.http.request<{ data: MarketingSubscriber }>({ method: 'POST', path: '/v1/marketing/subscribers', body: input, storefrontId: opts.storefrontId });
  }
  importSubscribers(input: { rows: Array<{ email: string; name?: string | null; tags?: string[] }>; tags?: string[]; attested: true }, opts: Store = {}) {
    return this.http.request<{ data: MarketingSubscriberImportResult }>({ method: 'POST', path: '/v1/marketing/subscribers/import', body: input, storefrontId: opts.storefrontId });
  }
  tagSubscriber(id: string, tags: string[], opts: Store = {}) {
    return this.http.request<{ data: MarketingSubscriber }>({ method: 'PUT', path: `/v1/marketing/subscribers/${encodeURIComponent(id)}/tags`, body: { tags }, storefrontId: opts.storefrontId });
  }
  /** Take someone off the list; only they can join again. */
  unsubscribeSubscriber(id: string, opts: Store = {}) {
    return this.http.request<{ data: MarketingSubscriber }>({ method: 'POST', path: `/v1/marketing/subscribers/${encodeURIComponent(id)}/unsubscribe`, storefrontId: opts.storefrontId });
  }

  // ── Segments ───────────────────────────────────────────────────────
  listSegments(opts: Store = {}) {
    return this.http.request<List<MarketingSegment>>({ method: 'GET', path: '/v1/marketing/segments', storefrontId: opts.storefrontId });
  }
  getSegment(id: string, opts: Store = {}) {
    return this.http.request<{ data: MarketingSegment }>({ method: 'GET', path: `/v1/marketing/segments/${encodeURIComponent(id)}`, storefrontId: opts.storefrontId });
  }
  createSegment(input: { name: string; rules?: MarketingSegmentRules }, opts: Store = {}) {
    return this.http.request<{ data: MarketingSegment }>({ method: 'POST', path: '/v1/marketing/segments', body: input, storefrontId: opts.storefrontId });
  }
  /** Count who rules would hold, without saving. */
  previewSegment(rules: MarketingSegmentRules, opts: Store = {}) {
    return this.http.request<{ data: MarketingSegmentPreview }>({ method: 'POST', path: '/v1/marketing/segments/preview', body: rules, storefrontId: opts.storefrontId });
  }
  updateSegment(id: string, patch: { name?: string; rules?: MarketingSegmentRules }, opts: Store = {}) {
    return this.http.request<{ data: MarketingSegment }>({ method: 'PUT', path: `/v1/marketing/segments/${encodeURIComponent(id)}`, body: patch, storefrontId: opts.storefrontId });
  }
  deleteSegment(id: string, opts: Store = {}) {
    return this.http.request<void>({ method: 'DELETE', path: `/v1/marketing/segments/${encodeURIComponent(id)}`, storefrontId: opts.storefrontId });
  }
  /** Add customers by hand (handles and/or emails); they are members whatever the conditions say. */
  addSegmentMembers(id: string, add: { handles?: string[]; emails?: string[] }, opts: Store = {}) {
    return this.http.request<{ data: MarketingSegment }>({ method: 'POST', path: `/v1/marketing/segments/${encodeURIComponent(id)}/members`, body: add, storefrontId: opts.storefrontId });
  }
}
