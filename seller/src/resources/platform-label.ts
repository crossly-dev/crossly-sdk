import type { HttpClient, IdempotencyOpts, JsonObject } from './_shared.js';

/**
 * Marketplace-issued shipping labels, one set of calls for every platform: `/v1/orders/:id/platform-label/*`.
 * Each platform supports what its label capability declares (pull for every label platform; purchase / quote /
 * options where the platform sells labels; state / package / packing slip where it generates them); any other
 * order gets a 400. Reached as `client.orders.platformLabel`.
 */
export class PlatformLabelResource {
  constructor(private http: HttpClient) {}

  /** Pull the marketplace's prepaid label into Crossly (same as orders.pullPlatformLabel). */
  pull(id: string, body: JsonObject = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/orders/${encodeURIComponent(id)}/platform-label/pull`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Marketplace-issued label: the platform's shipment (package, label, tracking). Records a label found on it. */
  state(id: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/orders/${encodeURIComponent(id)}/platform-label/state`,
    });
  }
  /** Marketplace-issued label: what buying one offers (weight tiers, mailbox state). */
  options(id: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/orders/${encodeURIComponent(id)}/platform-label/options`,
    });
  }
  /** Marketplace-issued label: a fresh, short-lived link to the platform's label sheet. Never store it. */
  url(id: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/orders/${encodeURIComponent(id)}/platform-label/url`,
    });
  }
  /** Marketplace-issued label: quote what buying one costs, before you are charged. */
  quote(id: string, body: JsonObject) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/orders/${encodeURIComponent(id)}/platform-label/quote`,
      body,
    });
  }
  /** Marketplace-issued label: buy a replacement / extra label, or have the platform generate it, and record it. */
  purchase(id: string, body: JsonObject = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/orders/${encodeURIComponent(id)}/platform-label/purchase`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Marketplace-issued label: what a change to the shipment's package costs, in cents. */
  quotePackage(id: string, body: JsonObject) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/orders/${encodeURIComponent(id)}/platform-label/package/quote`,
      body,
    });
  }
  /** Marketplace-issued label: save weight (oz) + box (in). `acceptCostCents` must cover a charged change. */
  updatePackage(id: string, body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/orders/${encodeURIComponent(id)}/platform-label/package`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Marketplace-issued label: a fresh link to the platform's own packing slip PDF. */
  packingSlip(id: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/orders/${encodeURIComponent(id)}/platform-label/packing-slip`,
    });
  }
}
