import type { HttpClient, IdempotencyOpts, StoreOpts } from './_shared.js';

/**
 * Store reviews (`client.storeReviews`, Hub → Storefront → Reviews): your store's Crossly reviews and the feedback it
 * earned on eBay and Etsy, in one list. Reply, take a review off your showcase or pin it there, import new marketplace
 * feedback, and ask for AI reply drafts. Hiding never removes a review from your public list or your rating.
 * Store-scoped (`storefrontId`, else the client's, else the default store). Scopes storefronts:read / storefronts:write.
 */
export type ReviewSource = 'crossly' | 'ebay' | 'etsy';

export interface StoreReview {
  id: string;
  source: ReviewSource;
  /** 1..5 (eBay: positive 5, neutral 3, negative 1). */
  rating: number;
  body: string | null;
  /** Masked reviewer handle. */
  reviewer: string | null;
  itemTitle: string | null;
  leftAt: string;
  reply: { body: string; at: string; editedAt: string | null } | null;
  hidden: boolean;
  featured: boolean;
  countsTowardRating: boolean;
}

export interface StoreReviewSummary {
  summary: { average: number | null; count: number; sources: Array<{ source: ReviewSource; count: number }> };
  sources: Array<{ platform: 'ebay' | 'etsy'; connected: boolean; imported: number; lastImportedAt: string | null }>;
}

export interface StoreReviewImportResult {
  platform: 'ebay' | 'etsy';
  ok: boolean;
  added: number;
  updated: number;
  error: string | null;
}

export interface StoreReviewListParams {
  q?: string;
  source?: ReviewSource | 'all';
  rating?: '1' | '2' | '3' | '4' | '5' | 'all';
  reply?: 'needs' | 'replied' | 'all';
  visibility?: 'shown' | 'hidden' | 'featured' | 'all';
  sort?: 'newest' | 'oldest' | 'lowest' | 'highest';
  page?: number;
  pageSize?: number;
}

export class StoreReviewsResource {
  constructor(private http: HttpClient) {}

  /** The store's reviews, newest first. `meta.total` is the full count. */
  list(params?: StoreReviewListParams, opts?: StoreOpts) {
    return this.http.request<{ data: StoreReview[]; meta: { total: number; page: number; pageSize: number } }>({
      method: 'GET', path: '/v1/storefront/reviews', query: params, ...opts,
    });
  }

  /** The rating across every source, and each import source's state. */
  summary(opts?: StoreOpts) {
    return this.http.request<{ data: StoreReviewSummary }>({ method: 'GET', path: '/v1/storefront/reviews/summary', ...opts });
  }

  /** Copy new eBay / Etsy feedback now (both, or one `platform`). */
  import(input: { platform?: 'ebay' | 'etsy' } = {}, opts?: IdempotencyOpts & StoreOpts) {
    return this.http.request<{ data: StoreReviewImportResult[] }>({ method: 'POST', path: '/v1/storefront/reviews/import', body: input, ...opts });
  }

  /** Post a public reply (posting again edits it). */
  reply(reviewId: string, body: string, opts?: IdempotencyOpts & StoreOpts) {
    return this.http.request<{ data: StoreReview }>({
      method: 'POST', path: `/v1/storefront/reviews/${encodeURIComponent(reviewId)}/reply`, body: { body }, ...opts,
    });
  }

  /** Take a review off the showcase (`hidden`) or pin it to its front (`featured`). */
  setFlags(reviewId: string, flags: { hidden?: boolean; featured?: boolean }, opts?: StoreOpts) {
    return this.http.request<{ data: StoreReview }>({
      method: 'PATCH', path: `/v1/storefront/reviews/${encodeURIComponent(reviewId)}`, body: flags, ...opts,
    });
  }

  /** Up to three AI reply drafts; nothing is posted. */
  suggestReply(reviewId: string, input: { tone?: 'friendly' | 'professional' | 'playful' | 'minimal' } = {}, opts?: StoreOpts) {
    return this.http.request<{ data: { suggestions: string[] } }>({
      method: 'POST', path: `/v1/storefront/reviews/${encodeURIComponent(reviewId)}/suggest-reply`, body: input, ...opts,
    });
  }
}
