import type { HttpClient } from './_shared.js';
import type {
  CreateWorldEarningPayoutAccountOnboardResponse,
  CreateWorldExperiencePurchaseResponse,
  CreateWorldExperiencePurchaseResponseData,
  CreateWorldExperienceReceiptAckResponse,
  CreateWorldMeReceiptRefundResponse,
  CreateWorldMeSubscriptionCancelResponse,
  CreateWorldMeSubscriptionPrivateServerCodeResponse,
  CreateWorldSpaceJoinResponse,
  GetWorldEconomyResponse,
  GetWorldExperienceRevenueResponse,
  GetWorldExperienceStoreResponse,
  GetWorldExperienceStoreResponseData,
  GetWorldPurchaseResponse,
  ListWorldEarningAffiliateResponse,
  ListWorldMeSubscriptionsResponse,
} from '../generated/api-types.js';

// ─── Crossly Carnival money: products, receipts, revenue, earnings ──────────
//
// What an experience sells (passes, developer products, subscriptions,
// private servers, paid access), paid random drop tables, the receipt list
// and revenue, the creator's earnings / ledger / payouts / commerce
// affiliate, and the published payout formula (docs/creator/05, 09 §4.7).
// Creator scopes: worlds:monetize (writes also need a Starter plan or higher).
// Player scopes: worlds:play — opening a purchase returns a checkoutPath; the
// player pays only inside the Crossly checkout sheet, never through a token.

export type WorldsProductKind = 'pass' | 'product' | 'subscription' | 'private_server' | 'paid_access';

export interface WorldsProduct {
  id: string;
  experienceId: string;
  kind: WorldsProductKind;
  name: string;
  description: string;
  iconUrl: string | null;
  priceCents: number;
  regionalPrices: Record<string, number>;
  placeId: string | null;
  active: boolean;
  paidRandom: boolean;
  tradeable: false;
  dropTableId: string | null;
  hourlyLimit: number;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}

export interface WorldsProductInput {
  kind: WorldsProductKind;
  name: string;
  description?: string;
  iconUrl?: string | null;
  priceCents: number;
  regionalPrices?: Record<string, number>;
  placeId?: string;
  paidRandom?: boolean;
  dropTableId?: string;
  hourlyLimit?: number;
  active?: boolean;
}

export interface WorldsDropEntry {
  id: string;
  name: string;
  weight: number;
  kind: 'cosmetic' | 'in_experience';
  rarity?: string;
}

export interface WorldsOdds {
  id: string;
  name: string;
  kind: string;
  rarity: string | null;
  weight: number;
  probability: number;
  percent: string;
}

export interface WorldsDropTable {
  id: string;
  experienceId: string;
  name: string;
  tableHash: string;
  reviewState: 'approved' | 'rejected' | string;
  reviewNote: string | null;
  odds: WorldsOdds[];
  simulation: { draws: number; seed: number; maxZ: number; passed: boolean; counts: Record<string, number> };
  createdAt: string;
}

export interface WorldsReceipt {
  receiptId: string;
  orderId: string;
  sub: string;
  productId: string;
  productKind: string;
  priceCents: number;
  taxCents: number;
  refundedCents: number;
  chargebackCents: number;
  netCents: number;
  state: 'paid' | 'delivered' | 'granted' | 'refunded' | 'revoked' | string;
  attempts: number;
  grantedAt: string | null;
  drop: { id: string; name: string; kind: string; rarity?: string } | null;
  createdAt: string;
}

export interface WorldsBalances {
  pendingCents: number;
  availableCents: number;
  heldCents: number;
  paidCents: number;
  lifetimeCents: number;
}

export interface WorldsEarnings {
  currency: 'usd';
  balances: WorldsBalances;
  payoutMinimumCents: number;
  nextPayoutDate: string;
  nextPayoutCents: number;
  carriesForward: boolean;
  eligibility: {
    eligible: boolean;
    adult: boolean;
    identityVerified: boolean;
    payoutAccountReady: boolean;
    countrySupported: boolean;
    missing: string[];
  };
  termsVersion: number;
  creatorSharePct: number;
  maturityDays: number;
}

export type WorldsPurchase = CreateWorldExperiencePurchaseResponseData;

type Page<T> = { data: T[]; pagination: { limit: number; nextCursor: string | null; hasMore: boolean } };
// Named shapes: the v1 parity scanner reads `request<…>(` with no nested `>` inside.
type Rec = Record<string, unknown>;
type ReceiptPage = Page<WorldsReceipt>;
type LedgerPage = Page<Rec>;
export interface WorldsPayout {
  id: string;
  period: string;
  amountCents: number;
  status: string;
  failure: string | null;
  destinationKind?: 'creator' | 'own_connect_fallback' | null;
  createdAt: string;
  paidAt: string | null;
}
export type CreatorPayoutAccount =
  | { status: 'not_started' }
  | { status: string; accountId: string; country: string | null; payoutsSupported: boolean; message: string | null };
export type WorldsStore = GetWorldExperienceStoreResponseData;

export class WorldsMoneyResource {
  constructor(private readonly http: HttpClient) {}

  /** What an experience sells. worlds:monetize. */
  products(experienceId: string, params: { includeArchived?: boolean } = {}) {
    return this.http.request<{ data: WorldsProduct[] }>({
      method: 'GET',
      path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/products`,
      query: params.includeArchived ? { includeArchived: 'true' } : {},
    });
  }

  createProduct(experienceId: string, input: WorldsProductInput, opts: { idempotencyKey?: string } = {}) {
    return this.http.request<{ data: WorldsProduct }>({
      method: 'POST',
      path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/products`,
      body: input,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  updateProduct(experienceId: string, productId: string, input: Partial<WorldsProductInput>) {
    return this.http.request<{ data: WorldsProduct }>({
      method: 'PATCH',
      path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/products/${encodeURIComponent(productId)}`,
      body: input,
    });
  }

  archiveProduct(experienceId: string, productId: string) {
    return this.http.request<{ data: WorldsProduct }>({
      method: 'POST',
      path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/products/${encodeURIComponent(productId)}/archive`,
      body: {},
    });
  }

  dropTables(experienceId: string) {
    return this.http.request<{ data: WorldsDropTable[] }>({
      method: 'GET',
      path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/drop-tables`,
    });
  }

  /** Declare a paid random item's table; Crossly validates, pre-simulates (10^6 draws) and hashes it. */
  createDropTable(experienceId: string, input: { name: string; entries: WorldsDropEntry[] }) {
    return this.http.request<{ data: WorldsDropTable }>({
      method: 'POST',
      path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/drop-tables`,
      body: input,
    });
  }

  /** Every purchase, newest first (cursor-paged; ?since=). */
  receipts(experienceId: string, params: { cursor?: string; limit?: number; since?: string } = {}) {
    return this.http.request<ReceiptPage>({
      method: 'GET',
      path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/receipts`,
      query: params,
    });
  }

  /** Acknowledge a grant your back-end made off-server. Idempotent. */
  ackReceipt(experienceId: string, orderId: string) {
    return this.http.request<CreateWorldExperienceReceiptAckResponse>({
      method: 'POST',
      path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/receipts/${encodeURIComponent(orderId)}/ack`,
      body: {},
    });
  }

  revenue(experienceId: string) {
    return this.http.request<GetWorldExperienceRevenueResponse>({
      method: 'GET',
      path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/revenue`,
    });
  }

  earnings() {
    return this.http.request<{ data: WorldsEarnings }>({ method: 'GET', path: '/v1/worlds/earnings' });
  }

  ledger(params: { cursor?: string; limit?: number } = {}) {
    return this.http.request<LedgerPage>({ method: 'GET', path: '/v1/worlds/earnings/ledger', query: params });
  }

  payouts() {
    return this.http.request<{ data: WorldsPayout[] }>({ method: 'GET', path: '/v1/worlds/earnings/payouts' });
  }

  /** Your creator payout account (your own, separate from any store's): not_started, pending, restricted, active, payouts_unavailable. */
  payoutAccount() {
    return this.http.request<{ data: CreatorPayoutAccount }>({
      method: 'GET',
      path: '/v1/worlds/earnings/payout-account',
    });
  }

  /** Start or resume Stripe onboarding for your creator payout account; returns a one-time Stripe URL. */
  onboardPayoutAccount(body: { country?: string } = {}) {
    return this.http.request<CreateWorldEarningPayoutAccountOnboardResponse>({ method: 'POST', path: '/v1/worlds/earnings/payout-account/onboard', body });
  }

  affiliate() {
    return this.http.request<ListWorldEarningAffiliateResponse>({ method: 'GET', path: '/v1/worlds/earnings/affiliate' });
  }

  /** The published payout formula, scheduled changes (90-day notice) and guarantees. */
  economy() {
    return this.http.request<GetWorldEconomyResponse>({ method: 'GET', path: '/v1/worlds/economy' });
  }

  /** An experience's store as the token's player sees it (worlds:play). */
  store(experienceId: string) {
    return this.http.request<GetWorldExperienceStoreResponse>({
      method: 'GET',
      path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/store`,
    });
  }

  /** Open a purchase sheet (worlds:play). The player pays at checkoutPath, in the Crossly checkout. */
  openPurchase(experienceId: string, productId: string) {
    return this.http.request<CreateWorldExperiencePurchaseResponse>({
      method: 'POST',
      path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/purchases`,
      body: { productId },
    });
  }

  purchase(intentId: string) {
    return this.http.request<GetWorldPurchaseResponse>({
      method: 'GET',
      path: `/v1/worlds/purchases/${encodeURIComponent(intentId)}`,
    });
  }

  cancelPurchase(intentId: string) {
    return this.http.request<CreateWorldSpaceJoinResponse>({
      method: 'POST',
      path: `/v1/worlds/purchases/${encodeURIComponent(intentId)}/cancel`,
      body: {},
    });
  }

  subscriptions() {
    return this.http.request<ListWorldMeSubscriptionsResponse>({ method: 'GET', path: '/v1/worlds/me/subscriptions' });
  }

  cancelSubscription(id: string) {
    return this.http.request<CreateWorldMeSubscriptionCancelResponse>({
      method: 'POST',
      path: `/v1/worlds/me/subscriptions/${encodeURIComponent(id)}/cancel`,
      body: {},
    });
  }

  privateServerCode(id: string) {
    return this.http.request<CreateWorldMeSubscriptionPrivateServerCodeResponse>({
      method: 'POST',
      path: `/v1/worlds/me/subscriptions/${encodeURIComponent(id)}/private-server-code`,
      body: {},
    });
  }

  /** Refund a developer product bought by mistake (inside the window, before it was granted). */
  refund(receiptId: string) {
    return this.http.request<CreateWorldMeReceiptRefundResponse>({
      method: 'POST',
      path: `/v1/worlds/me/receipts/${encodeURIComponent(receiptId)}/refund`,
      body: {},
    });
  }
}
