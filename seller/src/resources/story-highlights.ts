import type { HttpClient, IdempotencyOpts, StoreOpts } from './_shared.js';
import type { StoryOverlayInput } from './stories-live-studio.js';
import type { DeleteStoryResponse } from '../generated/api-types.js';

/**
 * Story highlights (`client.stories.highlights`): your stories saved to the store's profile and website under titled
 * tabs, like Instagram highlights. Each saved story is a copy, so it stays after the story expires. Store-scoped
 * (`storefrontId`, else the client's, else the default store). Scopes storefronts:read / storefronts:write.
 */
export interface StoryHighlightItem {
  id: string; mediaUrl: string; mediaType: 'image' | 'video'; overlays: StoryOverlayInput[]; listingId: string | null;
  durationMs: number; postedAt: string; caption: string | null; fit: 'cover' | 'contain';
  mediaTransform: { scale: number; x: number; y: number };
  listing: { id: string; slug: string; title: string; priceCents: number; image: string | null } | null;
}
export interface StoryHighlight {
  id: string; storefrontId: string; title: string; coverUrl: string | null; position: number; items: StoryHighlightItem[];
}
export interface ArchivedStory {
  id: string; mediaUrl: string; mediaKind: 'image' | 'video'; caption: string | null; overlays: StoryOverlayInput[];
  fit: 'cover' | 'contain'; mediaTransform: { scale: number; x: number; y: number }; taggedListingIds: string[];
  postedAt: string; expiresAt: string; active: boolean;
}

export class StoryHighlightsResource {
  constructor(private http: HttpClient) {}

  /** The store's highlights in display order, each with its saved stories (empty ones too). */
  list(opts?: StoreOpts) {
    return this.http.request<{ data: StoryHighlight[] }>({ method: 'GET', path: '/v1/storefront/highlights', ...opts });
  }

  /** Create one (title up to 24 characters; up to 50 per store), optionally saving stories into it at once. */
  create(input: { title: string; coverUrl?: string | null; storyIds?: string[] }, opts?: IdempotencyOpts & StoreOpts) {
    return this.http.request<{ data: StoryHighlight }>({ method: 'POST', path: '/v1/storefront/highlights', body: input, ...opts });
  }

  /** Rename or change the cover (coverUrl null = the first saved story). */
  update(highlightId: string, input: { title?: string; coverUrl?: string | null }, opts?: StoreOpts) {
    return this.http.request<{ data: StoryHighlight }>({ method: 'PATCH', path: `/v1/storefront/highlights/${encodeURIComponent(highlightId)}`, body: input, ...opts });
  }

  delete(highlightId: string, opts?: StoreOpts) {
    return this.http.request<DeleteStoryResponse>({ method: 'DELETE', path: `/v1/storefront/highlights/${encodeURIComponent(highlightId)}`, ...opts });
  }

  /** Every highlight id, first to last. */
  reorder(ids: string[], opts?: StoreOpts) {
    return this.http.request<{ data: StoryHighlight[] }>({ method: 'PUT', path: '/v1/storefront/highlights/order', body: { ids }, ...opts });
  }

  /** Save stories (live or archived, see `archive`) into a highlight, appended in order; ones already in it are skipped. */
  addStories(highlightId: string, storyIds: string[], opts?: StoreOpts) {
    return this.http.request<{ data: StoryHighlight }>({ method: 'POST', path: `/v1/storefront/highlights/${encodeURIComponent(highlightId)}/items`, body: { storyIds }, ...opts });
  }

  removeItem(highlightId: string, itemId: string, opts?: StoreOpts) {
    return this.http.request<{ data: StoryHighlight }>({ method: 'DELETE', path: `/v1/storefront/highlights/${encodeURIComponent(highlightId)}/items/${encodeURIComponent(itemId)}`, ...opts });
  }

  /** Every item id of the highlight, first to last. */
  reorderItems(highlightId: string, ids: string[], opts?: StoreOpts) {
    return this.http.request<{ data: StoryHighlight }>({ method: 'PUT', path: `/v1/storefront/highlights/${encodeURIComponent(highlightId)}/items/order`, body: { ids }, ...opts });
  }

  /** Your stories, live and expired, newest first. Next page: `{ before: meta.nextCursor }`. */
  archive(params?: { before?: string; limit?: number }, opts?: StoreOpts) {
    return this.http.request<{ data: ArchivedStory[]; meta: { nextCursor: string | null } }>({
      method: 'GET', path: '/v1/storefront/stories/archive', query: params, ...opts,
    });
  }
}
