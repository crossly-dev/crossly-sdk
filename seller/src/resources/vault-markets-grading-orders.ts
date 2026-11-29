import type { HttpClient, IdempotencyOpts, JsonObject } from './_shared.js';
import type { VaultStoreOpts } from './vault-markets-supply.js';
import type {
  CreateVaultMarketGradingOrderResponse,
  GetVaultMarketGradingOrderResponse,
  ListVaultMarketGradingCandidatesResponse,
} from '../generated/api-types.js';

// ─── Grading through Crossly: submissions, paid up front, every card back into your vault ──
//
// `client.vaultMarkets.gradingOrders`. Pick cards (raw units already in your vault, or inventory items, which are
// sent into the vault first), one grader and one service from the price book (`client.grading.priceBook()`),
// declared values, notes and add-ons; then pay. Each card's grade lands on the inventory item and every listing of
// it, keyed on the cert number. Money is integer CENTS of US dollars.

export type GradingOrderStatus =
  | 'draft'
  | 'paid'
  | 'shipped_to_grader'
  | 'received'
  | 'grading'
  | 'graded'
  | 'returned'
  | 'cancelled';

export interface GradingOrderCardInput {
  source: 'vault' | 'inventory';
  /** For `vault`: the raw vault unit. */
  vaultItemId?: string;
  /** For `inventory`: the item (matched to a catalogue product). */
  inventoryItemId?: string;
  declaredValueCents: number;
  notes?: string | null;
  /** Per-card add-on slugs from the price book (raw_review, crossover…). */
  addOns?: string[];
}

export interface CreateGradingOrderBody {
  graderSlug: string;
  tierSlug: string;
  cards: GradingOrderCardInput[];
  /** Order-level add-on slugs. */
  addOns?: string[];
  note?: string | null;
}

export interface ListGradingOrdersParams {
  status?: GradingOrderStatus;
  /** Only the ones still on their way. */
  active?: boolean;
  grader?: string;
  tier?: string;
  /** Number, card name or cert number. */
  q?: string;
  /** ISO dates. */
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
}

export type GradingPayResult =
  | { status: 'paid' }
  | { status: 'requires_payment' | 'requires_action'; clientSecret: string; paymentIntentId: string };

export class VaultMarketsGradingOrdersResource {
  constructor(private http: HttpClient) {}

  /** What can be graded: raw vault units and inventory items, each with a declared value to start from and why one cannot go. */
  candidates(q?: string) {
    return this.http.request<ListVaultMarketGradingCandidatesResponse>({
      method: 'GET',
      path: '/v1/vault-markets/grading/candidates',
      query: { q },
    });
  }

  /** Your submissions, newest first, with each one's contents (thumbnails, count). */
  list(params: ListGradingOrdersParams = {}, opts: VaultStoreOpts = {}) {
    const { active, limit, offset, ...rest } = params;
    return this.http.request<{ data: JsonObject[]; meta?: { hasMore?: boolean } }>({
      method: 'GET',
      path: '/v1/vault-markets/grading/orders',
      query: {
        ...rest,
        active: active == null ? undefined : active ? '1' : '0',
        limit: limit == null ? undefined : String(limit),
        offset: offset == null ? undefined : String(offset),
      },
      storefrontId: opts.storefrontId,
    });
  }

  /** Start a submission (a draft: priced, its vault units held). Nothing is charged until `pay`. */
  create(body: CreateGradingOrderBody, opts: IdempotencyOpts & VaultStoreOpts = {}) {
    return this.http.request<CreateVaultMarketGradingOrderResponse>({
      method: 'POST',
      path: '/v1/vault-markets/grading/orders',
      body,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  /** One submission: timeline, cards with grades, cert numbers and photos, costs, tracking. */
  get(id: string, opts: VaultStoreOpts = {}) {
    return this.http.request<GetVaultMarketGradingOrderResponse>({
      method: 'GET',
      path: `/v1/vault-markets/grading/orders/${encodeURIComponent(id)}`,
      storefrontId: opts.storefrontId,
    });
  }

  /** Cancel a draft; its vault units go back on their shelf. */
  cancel(id: string, opts: VaultStoreOpts = {}) {
    return this.http.request<{ status: 'cancelled' }>({
      method: 'POST',
      path: `/v1/vault-markets/grading/orders/${encodeURIComponent(id)}/cancel`,
      storefrontId: opts.storefrontId,
    });
  }

  /**
   * Pay a draft on your saved card. Needs a full-access token and an idempotencyKey (reuse it on retries). A
   * `requires_action` result needs the 3-D Secure step, then `confirmPayment`.
   */
  pay(id: string, opts: IdempotencyOpts & VaultStoreOpts = {}) {
    return this.http.request<GradingPayResult>({
      method: 'POST',
      path: `/v1/vault-markets/grading/orders/${encodeURIComponent(id)}/pay`,
      body: { savedCard: true },
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  /** After a 3-D Secure step: check the PaymentIntent with Stripe and mark the submission paid. */
  confirmPayment(id: string, paymentIntentId: string, opts: VaultStoreOpts = {}) {
    return this.http.request<{ status: 'paid' }>({
      method: 'POST',
      path: `/v1/vault-markets/grading/orders/${encodeURIComponent(id)}/pay/confirm`,
      body: { paymentIntentId },
      storefrontId: opts.storefrontId,
    });
  }
}
