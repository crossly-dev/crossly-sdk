import type { HttpClient } from './_shared.js';

/**
 * Store credit: your credit at each Crossly store (the store's own money, from a return, a loyalty reward or
 * goodwill). Checkout takes it off that store's items by itself; send `useStoreCredit: false` on the checkout to keep
 * it. Needs `buyer:wallet:read`.
 */
export interface BuyerStoreCredit {
  accountId: string;
  storeId: string;
  storeName: string;
  storeSlug: string;
  /** In cents. */
  balanceCents: number;
  currency: string;
  /** When the soonest part of the balance lapses, or null. */
  nextExpiryAt: string | null;
}

export class BuyerStoreCreditResource {
  constructor(private http: HttpClient) {}
  /** Your credit at every store where you hold some, biggest first. */
  list() {
    return this.http.request<{ data: BuyerStoreCredit[] }>({ method: 'GET', path: '/v1/buyer/store-credit' });
  }
}
