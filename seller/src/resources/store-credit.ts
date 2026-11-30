import type { HttpClient } from './_shared.js';

/**
 * Store credit: a per-store buyer credit ledger. Credit is the STORE's money (not Crossly Bucks): issued on returns,
 * loyalty rewards, goodwill or gift cards, and spent automatically on that store's items at checkout. Reading needs
 * `customers:read`, writing `customers:write`; the store is the token's store (or `X-Storefront-Id`).
 */
export type StoreCreditReason = 'return' | 'loyalty_reward' | 'goodwill' | 'gift_card' | 'order_spend' | 'order_refund' | 'expiry' | 'adjust';
export type StoreCreditIssueReason = 'return' | 'loyalty_reward' | 'goodwill' | 'gift_card';

export interface StoreCreditAccount {
  id: string;
  storeId: string;
  buyerId: string;
  buyerName: string;
  balanceCents: number;
  currency: string;
  nextExpiryAt: string | null;
  updatedAt: string;
}

export interface StoreCreditEntry {
  id: string;
  deltaCents: number;
  reason: StoreCreditReason;
  refType: string | null;
  refId: string | null;
  remainingCents: number;
  expiresAt: string | null;
  note: string | null;
  createdBy: string | null;
  createdAt: string;
}

export interface StoreCreditWrite {
  accountId: string;
  balanceCents: number;
  entry: StoreCreditEntry;
  /** True when the idempotency key had already written: nothing moved this time. */
  existing: boolean;
}

export interface StoreCreditPolicy {
  /** Days newly issued credit lasts; null = never expires. */
  expiryDays: number | null;
  /** Bonus on a return refunded as store credit, basis points (1000 = +10%). */
  returnBonusBps: number;
}

export interface IssueStoreCreditInput {
  buyerId: string;
  amountCents: number;
  reason?: StoreCreditIssueReason;
  note?: string | null;
  /** ISO date-time, or null = never; left out, the store policy decides. */
  expiresAt?: string | null;
}

export interface BuyerStoreCredit {
  accountId: string;
  storeId: string;
  storeName: string;
  storeSlug: string;
  balanceCents: number;
  currency: string;
  nextExpiryAt: string | null;
}

export class StoreCreditResource {
  constructor(private http: HttpClient) {}
  /** Buyers with credit at your store, biggest balance first; `meta.totalCents` is the credit outstanding. */
  list(query: { q?: string; limit?: number; offset?: number } = {}) {
    return this.http.request<{ data: StoreCreditAccount[]; meta?: { totalCents: number } }>({ method: 'GET', path: '/v1/store-credit', query });
  }
  /** Issue credit to a buyer who has bought from you. The idempotency key (optional) makes a retry issue once. */
  issue(input: IssueStoreCreditInput, idempotencyKey?: string) {
    return this.http.request<{ data: StoreCreditWrite }>({ method: 'POST', path: '/v1/store-credit', body: input, idempotencyKey });
  }
  /** One account with its entry history. */
  account(id: string) {
    return this.http.request<{ data: { account: StoreCreditAccount; entries: StoreCreditEntry[] } }>({ method: 'GET', path: `/v1/store-credit/accounts/${encodeURIComponent(id)}` });
  }
  /** Adjust a balance up or down (never below 0). */
  adjust(id: string, input: { deltaCents: number; note?: string | null }, idempotencyKey?: string) {
    return this.http.request<{ data: StoreCreditWrite }>({ method: 'POST', path: `/v1/store-credit/accounts/${encodeURIComponent(id)}/adjust`, body: input, idempotencyKey });
  }
  /** A customer's account at your store, or null. */
  customer(buyerId: string) {
    return this.http.request<{ data: StoreCreditAccount | null }>({ method: 'GET', path: `/v1/store-credit/customers/${encodeURIComponent(buyerId)}` });
  }
  /** The Crossly buyer behind a customer handle and their account here (nulls when there is no single one). */
  customerByHandle(handle: string) {
    return this.http.request<{ data: { buyerId: string | null; account: StoreCreditAccount | null } }>({ method: 'GET', path: `/v1/store-credit/customers/by-handle/${encodeURIComponent(handle)}` });
  }
  policy() {
    return this.http.request<{ data: StoreCreditPolicy }>({ method: 'GET', path: '/v1/store-credit/policy' });
  }
  savePolicy(policy: StoreCreditPolicy) {
    return this.http.request<{ data: StoreCreditPolicy }>({ method: 'PUT', path: '/v1/store-credit/policy', body: policy });
  }
}

/** A buyer's own store credit at every store (`buyer:wallet:read`). */
export class BuyerStoreCreditResource {
  constructor(private http: HttpClient) {}
  list() {
    return this.http.request<{ data: BuyerStoreCredit[] }>({ method: 'GET', path: '/v1/buyer/store-credit' });
  }
}
