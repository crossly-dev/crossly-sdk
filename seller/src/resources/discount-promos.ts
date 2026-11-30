import type { HttpClient, JsonObject, IdempotencyOpts } from './_shared.js';

// ─── Discounts › Sales and Offers ───────────────────────────────────────────
//
// Timed sales (percent off or one sale price over a window, on chosen marketplaces, for the listings a filter
// names, never under a floor; prices go back when the sale ends) and the "send offers to interested buyers"
// rules (price bands, exclusions, per-marketplace minimums, up to 2 follow-ups), saved as one workflow per
// marketplace. Mirrors Hub → Discounts → Sales / Offers; /v1/discounts/*.

export type DiscountSaleStatus = 'live' | 'scheduled' | 'ended';

export interface DiscountSaleInput {
  name: string;
  discountType: 'percent' | 'fixed_price';
  /** Whole percent off, 1-75 (percent sales). */
  percentOff?: number;
  /** The one sale price in cents (fixed-price sales). */
  fixedPriceCents?: number;
  /** ISO instant; omitted = now. */
  startsAt?: string;
  endsAt: string;
  /** Marketplaces; empty = every one whose price can be put back. */
  platforms?: string[];
  filter?: { tagsAny?: string[]; labelsAny?: string[]; category?: string; minAgeDays?: number; maxAgeDays?: number };
  /** Leave out listings whose sale price would fall under this, in cents. */
  floorCents?: number;
}

export interface OfferRulesInput {
  bands: Array<{ minCents: number; maxCents: number | null; percentOff: number }>;
  exclusions?: { nwt?: boolean; categories?: string[]; listedUnderHours?: number; labels?: string[]; skus?: string[] };
  platforms: Array<{ platform: string; enabled: boolean; minPercent?: number }>;
  followUps?: Array<{ afterDays: number; extraPercent: number }>;
  minInterested?: number;
}

export interface SendCrosslyOffersInput {
  /** Whole percent off, 1-50. */
  percentOff: number;
  expiresInHours?: number;
  message?: string;
  /** Only these listing UUIDs; omitted = every watched live Crossly listing. */
  listingIds?: string[];
}

export class DiscountPromosResource {
  constructor(private http: HttpClient) {}

  /** Your timed sales, newest first. Envelope: `{ data: DiscountSaleView[] }`. */
  listSales(params: { status?: DiscountSaleStatus } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/discounts/sales', query: params.status ? { status: params.status } : undefined });
  }

  /** Start a sale. Envelope: `{ data: { runId, workflowId, name } }`; the sale is listed a moment later. */
  createSale(body: DiscountSaleInput, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/discounts/sales', body, idempotencyKey: opts.idempotencyKey });
  }

  /** End a sale now. Envelope: `{ data: { id, ended, reverted } }`. */
  endSale(id: string) {
    return this.http.request<JsonObject>({ method: 'POST', path: `/v1/discounts/sales/${encodeURIComponent(id)}/end` });
  }

  /** The offer rules. Envelope: `{ data: { rules, workflows, updatedAt } }`. */
  getOfferRules() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/discounts/offer-rules' });
  }

  /** Save the offer rules (one workflow per marketplace). Envelope: as getOfferRules. */
  saveOfferRules(body: OfferRulesInput) {
    return this.http.request<JsonObject>({ method: 'PUT', path: '/v1/discounts/offer-rules', body });
  }

  /** Run history of the offer-rule workflows. */
  offerRulesActivity(params: { page?: number; pageSize?: number } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/discounts/offer-rules/activity', query: params });
  }

  /** Crossly shop: a watcher offer on every watched live listing (or a selection). */
  sendCrosslyOffersNow(body: SendCrosslyOffersInput, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/discounts/offer-rules/send-now', body, idempotencyKey: opts.idempotencyKey });
  }
}
