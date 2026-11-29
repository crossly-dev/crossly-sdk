import type { HttpClient, JsonObject } from './_shared.js';

/** A rolling insights period. */
export type ProfileInsightTimeframe = '7d' | '30d' | '90d' | '12mo';

// ─── Seller profile sharing (spec PF3) ──────────────────────────────────────

export class ProfileShareResource {
  constructor(private http: HttpClient) {}

  /**
   * What a public seller profile can be shared as: its shown stats (public display text only; a rounded or
   * tier stat never carries its number) and earned milestones, each with its share page and 1200x630 card
   * image. 404 when the profile is private or unknown. Envelope: `{ data }`.
   */
  targets(handle: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/sellers/${encodeURIComponent(handle)}/share-targets`,
    });
  }

  /**
   * Your profile's views, share actions and link previews by app (Discord, X, iMessage…), per UTC day.
   * Envelope: `{ data }`.
   */
  insights(timeframe: ProfileInsightTimeframe = '30d') {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/profile/insights/${encodeURIComponent(timeframe)}`,
    });
  }
}
