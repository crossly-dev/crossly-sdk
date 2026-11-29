import type { HttpClient } from './_shared.js';

/** One thing a marketplace still needs from a listing's policies. */
export interface PublishReadinessGap {
  kind: 'shipping' | 'return' | 'payment';
  /** Stable id, e.g. `shipping.charge`, `shipping.origin`, `return.window`. */
  key: string;
  /** In the seller's words: "shipping charge", "ship-from ZIP". */
  label: string;
}

export interface PlatformPublishReadiness {
  platform: string;
  ready: boolean;
  missing: PublishReadinessGap[];
  /** "Can't list on Mercari: missing shipping charge." — null when ready. */
  reason: string | null;
  /** Where the seller fixes it (a Settings → Policies path), null when ready. */
  fixPath: string | null;
}

export interface ListingPublishReadiness {
  listingId: string;
  ready: boolean;
  platforms: PlatformPublishReadiness[];
}

// ─── Listing readiness (what every publish checks first) ───

export class ListingReadinessResource {
  constructor(private http: HttpClient) {}

  /**
   * Can this listing publish to each marketplace, and what is missing? The same check every publish enforces:
   * your store's and your default policies fill in first, and a marketplace still missing a required term
   * (shipping charge, who pays, handling time, ship-from ZIP, returns, payment) is held with this reason.
   * `platforms` defaults to every marketplace the listing has settings for. Scope `listings:read`.
   */
  check(listingId: string, platforms?: readonly string[]) {
    return this.http.request<ListingPublishReadiness>({
      method: 'GET',
      path: `/v1/listings/${encodeURIComponent(listingId)}/readiness`,
      query: platforms && platforms.length > 0 ? { platforms: platforms.join(',') } : undefined,
    });
  }
}
