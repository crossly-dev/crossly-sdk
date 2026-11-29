import type { HttpClient, IdempotencyOpts } from './_shared.js';
import type { CreateOrderCorrectTrackingResponse } from '../generated/api-types.js';

/** POST /v1/orders/:id/correct-tracking — what the correction did. */
export type TrackingCorrection = CreateOrderCorrectTrackingResponse;

/**
 * Tracking already sent to the marketplace. Reached as `client.orders.tracking`.
 */
export class OrderTrackingResource {
  constructor(private http: HttpClient) {}

  /**
   * Replace a wrong tracking number, on Crossly and on the marketplace, where the platform can change tracking it
   * already holds. Refused (validation_error) where it can't (update it on the marketplace), when the tracking came
   * with a label (void the label instead) or the order is closed or delivered; conflict while the last update is in flight.
   */
  correct(id: string, body: { trackingNumber: string; carrier?: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<TrackingCorrection>({
      method: 'POST',
      path: `/v1/orders/${encodeURIComponent(id)}/correct-tracking`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
