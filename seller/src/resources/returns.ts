/**
 * Returns: the seller's physical-return records (/v1/returns), the Crossly-marketplace return requests
 * (source=request, accept / decline) and a checked return's next steps (back-to-selling). Split out of orders.ts,
 * which re-exports it.
 */
import type { HttpClient, IdempotencyOpts, JsonObject, PaginationParams } from './_shared.js';
import type { ReturnCreateInput, ReturnLabel, ReturnRefundQuote, ReturnRequest, ReturnUpdateInput } from './orders-types.js';

/** GET /v1/returns/{id}/back-to-selling (shared returns-back-to-selling.ts BackToSelling, plus the return id). */
export interface ReturnBackToSelling {
  returnId: string;
  returnStatus: string;
  /** The return is at the Restock step (inspected or restocked). */
  ready: boolean;
  /** What applies now, in this order: relist, condition, grade, rent, wholesale. */
  choices: Array<'relist' | 'condition' | 'grade' | 'rent' | 'wholesale'>;
  listingId: string | null;
  inventoryItemId: string | null;
  condition: string | null;
  /** Conditions below the current one, best first. */
  downgrades: string[];
  /** The order's sale price, in cents. */
  valueCents: number | null;
  /**
   * `valueCents` in US dollar cents at the sale day's rate: what the "$100 or more" grading threshold is measured
   * on. null when the currency has no exchange rate (grading is then not offered). Optional for older servers.
   */
  valueUsdCents?: number | null;
  /** The currency of `valueCents`: the order's sale currency (ISO 4217, upper case). Optional for older servers. */
  currency?: string;
  /** The pending restock prompt: the marketplaces one republish puts it back on. */
  restockPrompt: { id: string; platforms: string[] } | null;
  livePlatforms: string[];
}

/** The seller's return records (`/v1/returns`), and the Crossly-marketplace return requests. Re-exported by orders.ts. */
export class ReturnsResource {
  constructor(private http: HttpClient) {}

  /**
   * `assignee`: work assignment, 'me', 'none', 'any' or a team member id (see `workAssignment`). Each record carries
   * `currency`: the currency of its `refundAmount` and `restockingFeeCents`, its order's sale currency (ISO 4217,
   * upper case, never null). `returnLabelCostCents` is US dollars.
   */
  list(params: PaginationParams & { status?: string; assignee?: string } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/returns', query: params });
  }
  /** OPEN return requests buyers made on the Crossly marketplace, newest first. */
  listRequests(params: PaginationParams = {}) {
    return this.http.request<{ data: ReturnRequest[]; pagination: { page: number; limit: number } }>({
      method: 'GET',
      path: '/v1/returns',
      query: { ...params, source: 'request' },
    });
  }
  /**
   * Accept a return request: a prepaid return label + a linked return record,
   * and optionally a refund now (`refund.amount` in the order's currency; needs orders:refund). The `refund` that
   * comes back names its `currency`. Without one, the rest is refunded when the return is delivered.
   */
  accept(id: string, body: { refund?: { amount?: number; reason?: string } } = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<ReturnRequest & { labelUrl: string | null; refund: JsonObject | null }>({
      method: 'POST',
      path: `/v1/returns/${encodeURIComponent(id)}/accept`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Decline with a reason the buyer reads. Does not close it: the buyer can ask Crossly to decide. */
  decline(id: string, body: { reason: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<ReturnRequest>({
      method: 'POST',
      path: `/v1/returns/${encodeURIComponent(id)}/decline`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** One return record, with `currency` (its order's sale currency) for `refundAmount` and `restockingFeeCents`. */
  get(id: string) {
    return this.http.request<JsonObject>({ method: 'GET', path: `/v1/returns/${encodeURIComponent(id)}` });
  }
  /**
   * Open a return on an order. `restockingFeeCents` omitted = the store return policy's fee; `refundOnReceipt`
   * refunds through the order's marketplace when the return label shows it delivered, or when you inspect it.
   * The record that comes back names its `currency` (the order's sale currency), like `get`.
   */
  create(body: ReturnCreateInput, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/returns',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * Move the return on, or change its reason, notes, restocking fee or refund-on-receipt. The record that comes back
   * names its `currency` (the order's sale currency), like `get`.
   */
  update(id: string, body: ReturnUpdateInput | JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PATCH',
      path: `/v1/returns/${encodeURIComponent(id)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** What a refund on this return sends back (cents): what is left on the order less the restocking fee. */
  refundQuote(id: string) {
    return this.http.request<ReturnRefundQuote>({
      method: 'GET',
      path: `/v1/returns/${encodeURIComponent(id)}/refund-quote`,
    });
  }
  /**
   * Buy a prepaid return label for the return, on an order from any marketplace (the order addresses swapped, paid
   * from the shipping wallet). `shareUrl` is the link the buyer prints; `sendToBuyer` posts it through the order
   * messages. Safe to repeat: a return that has its label returns it with `alreadyPurchased: true`.
   */
  buyLabel(id: string, body: { sendToBuyer?: boolean } = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<ReturnLabel>({
      method: 'POST',
      path: `/v1/returns/${encodeURIComponent(id)}/label`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Send the return's label link to the buyer through the order messages. */
  sendLabel(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<ReturnLabel>({
      method: 'POST',
      path: `/v1/returns/${encodeURIComponent(id)}/label/send`,
      body: {},
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * What an inspected or restocked return can do next ("Back to selling"): relist on the marketplaces it came off
   * (`restockPrompt`, republished with `restockPrompts.republish`), the condition downgrades, and whether grading,
   * rentals and wholesale apply. Read-only.
   */
  backToSelling(id: string) {
    return this.http.request<ReturnBackToSelling>({
      method: 'GET',
      path: `/v1/returns/${encodeURIComponent(id)}/back-to-selling`,
    });
  }
}
