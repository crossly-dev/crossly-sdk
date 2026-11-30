import type { HttpClient, IdempotencyOpts } from './_shared.js';

/** A buyer's cancel request on one order (GET /v1/orders/:id/cancel-request). */
export interface CancelRequest {
  /** The cancel_requested detected event the request came in as. */
  eventId: string;
  orderId: string;
  platform: string;
  /** open = waiting on you; approved / declined = answered; closed = shipped or cancelled before an answer. */
  state: 'open' | 'approved' | 'declined' | 'closed';
  eventStatus: string;
  requestedAt: string;
  /** Deadline to answer (eBay decides an unanswered request itself after three days); null when unknown. */
  respondBy: string | null;
  reason: string | null;
  title: string | null;
  buyer: string | null;
  /** What the buyer gets back on an approve, when known. */
  refund: { amount: number; currency: string | null } | null;
  canApprove: boolean;
  /** Crossly can cancel it on the marketplace itself; else approve there and respond with recordOnly: true. */
  approveOnPlatform: boolean;
  /** Crossly can send a decline to the marketplace (no marketplace offers it yet). */
  declineOnPlatform: boolean;
  response: {
    decision: 'approved' | 'declined';
    reason: string | null;
    at: string;
    by: string | null;
    onPlatform: boolean;
  } | null;
}

export interface CancelRequestResponse {
  request: CancelRequest;
  /** The answer reached the marketplace. */
  platformDone: boolean;
  /** What is left to do on the marketplace, in a sentence; null when nothing. */
  nextStep: string | null;
}

export interface RespondCancelRequestBody {
  decision: 'approve' | 'decline';
  /** Decline: already_shipped | shipping_today | buyer_agreed | custom_made | other, or your own words. */
  reason?: string;
  /** Approve where Crossly cannot cancel on the marketplace: you approved it there; record it, send nothing. */
  recordOnly?: boolean;
}

/** Buyers asking to cancel an order. Reached as `client.orders.cancelRequests`. */
export class OrderCancelRequestsResource {
  constructor(private http: HttpClient) {}

  /** Every cancel request still waiting on you, newest first. */
  list() {
    return this.http.request<{ data: CancelRequest[] }>({ method: 'GET', path: '/v1/orders/cancel-requests' });
  }

  /** The cancel request on this order, or `data: null` when the buyer has not asked. */
  get(orderId: string) {
    return this.http.request<{ data: CancelRequest | null }>({
      method: 'GET',
      path: `/v1/orders/${encodeURIComponent(orderId)}/cancel-request`,
    });
  }

  /**
   * Approve or decline it. Approve cancels the order on the marketplace and restocks (a Crossly-marketplace order
   * refunds the buyer: needs orders:refund). Decline is recorded; Crossly cannot send it to a marketplace yet, so
   * `nextStep` says to decline it there before `respondBy`. 409 cancel_request_answered on a second answer.
   */
  respond(orderId: string, body: RespondCancelRequestBody, opts: IdempotencyOpts = {}) {
    return this.http.request<CancelRequestResponse>({
      method: 'POST',
      path: `/v1/orders/${encodeURIComponent(orderId)}/cancel-request/respond`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
