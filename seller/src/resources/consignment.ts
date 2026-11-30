import type { HttpClient, IdempotencyOpts, StoreOpts } from './_shared.js';

/**
 * Consign with me (`client.consignment`, Hub → Storefront → Consignment): sell other people's items. Consignors and
 * their agreements, the intake queue fed by your public Consign with us page, items unsold past their term, payouts
 * ("Mark paid") and monthly statements. The consignor's share of each sale is booked as cost of goods, never as your
 * revenue. `splitBps` is the CONSIGNOR's share in basis points (6000 = 60% to them).
 * Store-scoped (`storefrontId`, else the client's, else the default store). Scopes storefronts:read / storefronts:write.
 */
export type ConsignUnsoldAction = 'return' | 'donate' | 'buyout' | 'reduce';
export type ConsignResolution = 'returned' | 'donated' | 'bought_out' | 'reduced' | 'extended';
export type ConsignPayoutMethod = 'manual' | 'stripe_connect_transfer';

export interface ConsignmentTerms {
  splitBps: number;
  minPriceCents: number | null;
  durationDays: number;
  unsoldAction: ConsignUnsoldAction;
}

export interface ConsignmentSettings {
  accepting: boolean;
  showOnProfile: boolean;
  intro: string | null;
  terms: ConsignmentTerms;
}

export interface Consignor {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  payoutMethod: ConsignPayoutMethod;
  stripeAccountOnFile: boolean;
  defaultSplitBps: number;
  notes: string | null;
  archived: boolean;
  createdAt: string;
  items: number;
  activeItems: number;
  soldItems: number;
  soldCents: number;
  owedCents: number;
  paidCents: number;
}

export interface ConsignmentAgreement {
  id: string;
  consignorId: string;
  terms: ConsignmentTerms;
  signedAt: string | null;
  signatureName: string | null;
  createdAt: string;
}

export interface ConsignedItem {
  itemId: string;
  title: string;
  image: string | null;
  state: 'active' | 'sold' | 'ended';
  splitBps: number;
  minPriceCents: number | null;
  dueAt: string | null;
  resolvedAt: string | null;
  resolution: ConsignResolution | null;
  soldAt: string | null;
  saleCents: number | null;
  shareCents: number | null;
}

export interface ConsignorPayout {
  id: string;
  amountCents: number;
  method: ConsignPayoutMethod;
  note: string | null;
  paidAt: string;
  stripeTransferId: string | null;
}

export interface ConsignorDetail {
  consignor: Consignor;
  agreements: ConsignmentAgreement[];
  items: ConsignedItem[];
  payouts: ConsignorPayout[];
}

export interface ConsignmentIntake {
  id: string;
  status: 'pending' | 'accepted' | 'declined';
  name: string;
  email: string | null;
  phone: string | null;
  description: string;
  photos: string[];
  itemCount: number;
  consignorId: string | null;
  itemIds: string[];
  declineReason: string | null;
  createdAt: string;
  decidedAt: string | null;
}

export interface ConsignmentDueItem {
  itemId: string;
  title: string;
  image: string | null;
  consignorId: string;
  consignorName: string;
  dueAt: string;
  daysOver: number;
  unsoldAction: ConsignUnsoldAction;
  minPriceCents: number | null;
}

export interface ConsignorStatement {
  consignor: { id: string; name: string; email: string | null };
  storeName: string;
  month: string;
  periodStart: string;
  periodEnd: string;
  openingOwedCents: number;
  lines: Array<{ date: string; kind: 'sale' | 'buyout' | 'payout'; label: string; grossCents: number | null; amountCents: number }>;
  salesCents: number;
  shareCents: number;
  buyoutCents: number;
  paidCents: number;
  closingOwedCents: number;
}

export interface ConsignorInput {
  name: string;
  email?: string | null;
  phone?: string | null;
  payoutMethod?: ConsignPayoutMethod;
  stripeAccountId?: string | null;
  notes?: string | null;
  agreement?: { terms: ConsignmentTerms; signatureName?: string | null; signed?: boolean };
}

type Page = { total: number; page: number; pageSize: number };
const one = (id: string) => `/v1/storefront/consignment/consignors/${encodeURIComponent(id)}`;

export class ConsignmentResource {
  constructor(private http: HttpClient) {}

  settings(opts?: StoreOpts) {
    return this.http.request<{ data: ConsignmentSettings }>({ method: 'GET', path: '/v1/storefront/consignment/settings', ...opts });
  }

  updateSettings(patch: Partial<ConsignmentSettings>, opts?: StoreOpts) {
    return this.http.request<{ data: ConsignmentSettings }>({ method: 'PATCH', path: '/v1/storefront/consignment/settings', body: patch, ...opts });
  }

  /** Intakes to review and items unsold past their term. */
  needsYou(params?: { limit?: number }, opts?: StoreOpts) {
    return this.http.request<{ data: { pendingIntakes: number; dueItems: number; due: ConsignmentDueItem[] } }>({
      method: 'GET', path: '/v1/storefront/consignment/needs-you', query: params, ...opts,
    });
  }

  listConsignors(params?: { q?: string; status?: 'active' | 'archived' | 'all'; owed?: 'owed' | 'all'; page?: number; pageSize?: number }, opts?: StoreOpts) {
    return this.http.request<{ data: Consignor[]; meta: Page }>({ method: 'GET', path: '/v1/storefront/consignment/consignors', query: params, ...opts });
  }

  createConsignor(input: ConsignorInput, opts?: IdempotencyOpts & StoreOpts) {
    return this.http.request<{ data: Consignor }>({ method: 'POST', path: '/v1/storefront/consignment/consignors', body: input, ...opts });
  }

  getConsignor(id: string, opts?: StoreOpts) {
    return this.http.request<{ data: ConsignorDetail }>({ method: 'GET', path: one(id), ...opts });
  }

  updateConsignor(id: string, patch: Partial<Omit<ConsignorInput, 'agreement'>> & { defaultSplitBps?: number; archived?: boolean }, opts?: StoreOpts) {
    return this.http.request<{ data: Consignor }>({ method: 'PATCH', path: one(id), body: patch, ...opts });
  }

  addAgreement(id: string, input: { terms: ConsignmentTerms; signatureName?: string | null; signed?: boolean }, opts?: IdempotencyOpts & StoreOpts) {
    return this.http.request<{ data: ConsignmentAgreement }>({ method: 'POST', path: `${one(id)}/agreements`, body: input, ...opts });
  }

  assignItem(id: string, inventoryItemId: string, opts?: StoreOpts) {
    return this.http.request<{ data: { ok: true } }>({ method: 'POST', path: `${one(id)}/items`, body: { inventoryItemId }, ...opts });
  }

  /** "Mark paid": at most what is owed. A Stripe payout carries the transfer id you made. */
  recordPayout(
    id: string,
    input: { amountCents: number; method?: ConsignPayoutMethod; stripeTransferId?: string | null; note?: string | null; paidAt?: string },
    opts?: IdempotencyOpts & StoreOpts,
  ) {
    return this.http.request<{ data: ConsignorPayout }>({ method: 'POST', path: `${one(id)}/payouts`, body: input, ...opts });
  }

  statement(id: string, month: string, opts?: StoreOpts) {
    return this.http.request<{ data: ConsignorStatement }>({ method: 'GET', path: `${one(id)}/statement`, query: { month }, ...opts });
  }

  /** Settle a consigned item by its inventory item id. */
  resolveItem(inventoryItemId: string, resolution: ConsignResolution, opts?: StoreOpts) {
    return this.http.request<{ data: { inventoryItemId: string; resolution: ConsignResolution; dueAt: string | null; buyoutShareCents: number | null } }>({
      method: 'POST', path: `/v1/storefront/consignment/items/${encodeURIComponent(inventoryItemId)}/resolve`, body: { resolution }, ...opts,
    });
  }

  listIntakes(params?: { status?: 'pending' | 'accepted' | 'declined' | 'all'; page?: number; pageSize?: number }, opts?: StoreOpts) {
    return this.http.request<{ data: ConsignmentIntake[]; meta: Page }>({ method: 'GET', path: '/v1/storefront/consignment/intakes', query: params, ...opts });
  }

  acceptIntake(
    id: string,
    input: { consignorId?: string; items?: Array<{ title: string; photos?: string[] }>; magicDraft?: boolean } = {},
    opts?: IdempotencyOpts & StoreOpts,
  ) {
    return this.http.request<{ data: { intake: ConsignmentIntake; consignorId: string; itemIds: string[] } }>({
      method: 'POST', path: `/v1/storefront/consignment/intakes/${encodeURIComponent(id)}/accept`, body: input, ...opts,
    });
  }

  declineIntake(id: string, reason?: string | null, opts?: StoreOpts) {
    return this.http.request<{ data: ConsignmentIntake }>({
      method: 'POST', path: `/v1/storefront/consignment/intakes/${encodeURIComponent(id)}/decline`, body: { reason: reason ?? null }, ...opts,
    });
  }
}
