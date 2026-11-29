/**
 * Offsite ads — `/api/v1/ads/*`.
 *
 * A separate resource because it is a separate product. Authenticated by
 * the same `cbx_` merchant key, since it is the same merchant either
 * way and a second credential would be a second thing to leak, rotate
 * and revoke for no gain.
 *
 * The budget lives in CBX (`client.cbx.ads.adCredit()`); everything here
 * is about what that budget buys on external networks.
 */
import type { HttpClient, JsonObject } from './_shared.js';

export type OffsiteNetwork = 'google' | 'meta' | 'tiktok' | 'reddit' | 'pinterest';

export class AdsResource {
  constructor(private http: HttpClient) {}

  /**
   * Your offsite-ads opt-in and its terms.
   *
   * Offsite ads spend your CBX advertising budget on external networks
   * at our discretion. Your item gets promoted; the traffic lands on
   * Crossly.
   *
   * OFF unless you turn it on, and nothing enables it on your behalf.
   *
   * Media is passed through AT COST with a separate, disclosed
   * management fee, so you can always see how much of your budget
   * reached the auction.
   *
   * `networkWired` false means no ad network is connected yet — the
   * campaign endpoint will refuse rather than report a campaign that
   * does not exist.
   */
  offsite() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/ads/offsite' });
  }

  /**
   * Turn offsite ads on or off. Yours alone to set.
   *
   * `maxOffsiteShareBps` caps how much of your budget may leave the
   * platform, so opting in does not mean discovering the whole thing
   * went to Google.
   *
   * `minReturnBps` is a STOP, not a guarantee: below it, offsite spend
   * auto-pauses and the rest reverts to on-platform placement. Nobody
   * can honestly promise ad performance; what can be promised is that
   * it stops. 20000 means $2 of attributed revenue per $1 spent.
   *
   * Toggling either way clears any existing auto-pause, so turning it
   * back on later does not inherit a pause from months ago.
   *
   * When one of your ads brings a buyer who purchases somebody ELSE's
   * item, it is reported to you as spillover (see `offsiteReport`) —
   * never credited back. A high spillover rate is your signal that the
   * traffic is not buying your item, and the return floor stops the spend.
   */
  setOffsite(params: {
    enabled: boolean;
    maxOffsiteShareBps?: number;
    minReturnBps?: number;
    returnWindowDays?: number;
    allowedNetworks?: OffsiteNetwork[];
  }) {
    return this.http.request<JsonObject>({
      method: 'PUT',
      path: '/v1/ads/offsite',
      body: params,
    });
  }

  /**
   * What your offsite budget bought — including the misses.
   *
   * Spend, impressions and clicks are reported whether or not anything
   * converted. A report showing only conversions is a report nobody can
   * audit, and this is a feature where you handed over discretion over
   * your own money.
   *
   * `mediaCostCents` against `managementFeeCents` answers "how much of
   * my budget reached the auction" — recorded separately so the answer
   * survives.
   *
   * `spilloverConversions` is sales your ads produced on OTHER sellers'
   * items. It is REPORTED, not paid for — a high rate is your signal to
   * switch offsite off, and the return floor is what stops spend that is
   * not working. A credit-back would be farmable with a decoy listing:
   * advertise something cheap and obscure, drive broad traffic, collect
   * a share of the fee on every other seller's sale.
   */
  // The window is passed as `query`, not concatenated onto the path.
  // Interpolating it made this call site look like it carried a trailing
  // path param, so v1-parity.test.ts reported a route that exists as
  // unbacked.
  //
  // Keep this note OUT of the request object. That test matches the object
  // body within a 400-character window, and a long comment inside it pushes
  // the closing brace out of range — which reads as the method not existing
  // at all. Same symptom, opposite cause, and it cost a second cycle.
  offsiteReport(params?: { sinceDays?: number }) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/ads/offsite/report',
      query: params?.sinceDays ? { sinceDays: String(params.sinceDays) } : undefined,
    });
  }

  /**
   * Whether an item can run offsite, and why not.
   *
   * Reasons: `not_opted_in`, `auto_paused`, `network_not_allowed`,
   * `category_not_allowlisted`, `no_adapter`, `no_budget`.
   *
   * The category check is an ALLOWLIST, so an unclassified category is
   * not eligible. Ad networks suspend the ACCOUNT over a prohibited
   * item, and that account is one shared resource across every merchant
   * using this — so one listing could take offsite ads away from all of
   * them.
   */
  offsiteEligibility(params: { network: OffsiteNetwork; category: string }) {
    const q = new URLSearchParams({ network: params.network, category: params.category });
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/ads/offsite/eligibility?${q.toString()}`,
    });
  }

  /**
   * Clear an auto-pause and resume offsite spend.
   *
   * 409 when you are not actually paused. Read the pause reason first —
   * resuming without changing anything usually just trips the floor
   * again over the next window.
   */
  resumeOffsite() {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/ads/offsite/resume',
    });
  }

  /**
   * Launch an offsite campaign for an item.
   *
   * Creative is built from the structured fields you pass — title,
   * condition as you recorded it, price, image. No prose is generated
   * and no claims are invented: an ad saying "mint" or "authenticated"
   * when your listing says neither is a misrepresentation we authored
   * and YOU would take the dispute for.
   *
   * Refuses with 403 when no network is wired, rather than returning a
   * campaign that does not exist.
   */
  createOffsiteCampaign(params: {
    network: OffsiteNetwork;
    listingId?: string | null;
    category: string;
    title: string;
    condition?: string;
    priceCents: number;
    imageUrl?: string;
    landingUrl: string;
    dailyBudgetCents: number;
  }) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/ads/offsite/campaigns',
      body: params,
    });
  }
}
