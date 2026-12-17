import type { HttpClient, IdempotencyOpts } from './_shared.js';

/**
 *   unknown     not checked yet
 *   off         the eBay account does not use business policies (eBay refuses listings through the Inventory API)
 *   turning_on  the opt-in was sent; eBay can take up to 24 h
 *   on          business policies are on
 */
export type EbayBusinessPoliciesStatus = 'unknown' | 'off' | 'turning_on' | 'on';

/** Whether an eBay account uses Business Policies, and the publishes waiting for them. */
export interface EbayBusinessPolicies {
  connectionId: string;
  /** EBAY_US, EBAY_GB, ... */
  marketplaceId: string;
  status: EbayBusinessPoliciesStatus;
  optInRequestedAt: string | null;
  /** `seller` = the turn-on button or this API; `auto` = Crossly, when an eBay listing needed them. */
  optInSource: 'seller' | 'auto' | null;
  activeAt: string | null;
  checkedAt: string | null;
  /** A shipping, return and payment policy were set up after it turned on (eBay US). */
  policiesReady: boolean;
  /** eBay publishes waiting for it; they go live on their own once it is on. */
  heldListings: number;
  lastError: string | null;
  copy: { title: string; body: string; actionLabel: string | null };
}

const path = (accountId: string) => `/v1/connections/${encodeURIComponent(accountId)}/ebay-business-policies`;

/**
 * eBay Business Policies for one eBay connection: eBay needs them on every listing. `turnOn` opts the account in
 * (eBay can take up to 24 h); Crossly then sets up shipping, return and payment policies and publishes the listings
 * that were waiting. Crossly also turns them on by itself when an eBay publish needs them.
 */
export class EbayBusinessPoliciesResource {
  constructor(private http: HttpClient) {}

  /** The account's status (asks eBay when it is not on yet). */
  get(accountId: string) {
    return this.http.request<{ data: EbayBusinessPolicies }>({ method: 'GET', path: path(accountId) });
  }

  /** Turn Business Policies on for the account. Already on or turning on: no change. */
  turnOn(accountId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: EbayBusinessPolicies }>({
      method: 'POST',
      path: `${path(accountId)}/turn-on`,
      body: {},
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
