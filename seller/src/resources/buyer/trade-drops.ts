// ── Trade drops and pre-books (buyer side) ───────────────────────────
//
// Composed onto `BuyerResource` as `buyer.tradeDrops`. Needs a BUYER token
// (`crossly_oat_…`). Drops sellers release only to their approved trade buyers
// or to a catalog's audience; a pre-book reserves quantity now with a deposit
// and the balance is invoiced when the seller releases the stock.
//
// Nothing here spends money: reserving is the ordinary cart (`buyer.cart.add`
// with a listing's slug) and checkout on Crossly, which takes the deposit.

import type { HttpClient } from '../_shared.js';

export type TradeDropAudience = 'trade' | 'catalog';
export type TradeDropKind = 'release' | 'prebook';
export type PrebookStatus = 'awaiting_release' | 'invoiced' | 'paid' | 'cancelled' | 'failed';

export interface BuyerTradeDrop {
  id: string;
  name: string;
  description: string | null;
  coverImageUrl: string | null;
  status: string;
  audience: TradeDropAudience;
  kind: TradeDropKind;
  /** Deposit taken at checkout, in basis points of the line (pre-books). */
  depositBps: number | null;
  /** Expected ship date of pre-booked stock (YYYY-MM-DD). */
  shipBy: string | null;
  /** Days the balance invoice gives you. */
  balanceNetDays: number | null;
  perCustomerLimit: number | null;
  dropAt: string;
  endsAt: string | null;
  sellerUserId: string;
  sellerName: string | null;
  sellerUsername: string | null;
  listingCount: number;
}

export interface TradeDropListing {
  platformListingId: string;
  listingId: string;
  /** Add it to your cart by this. */
  slug: string | null;
  title: string | null;
  imageUrl: string | null;
  priceCents: number | null;
  quantity: number | null;
  status: string;
}

export interface PrebookReservation {
  id: string;
  dropId: string;
  platformListingId: string | null;
  title: string | null;
  quantity: number;
  depositCents: number;
  balanceCents: number;
  status: PrebookStatus;
  invoiceId: string | null;
  invoiceNumber: string | null;
  balanceDueAt: string | null;
  createdAt: string;
}

export interface BuyerPrebook extends PrebookReservation {
  dropName: string;
  sellerUserId: string;
  sellerName: string | null;
  shipBy: string | null;
}

export class BuyerTradeDropsResource {
  constructor(private readonly http: HttpClient) {}

  /** Upcoming and live trade drops open to you. */
  list() {
    return this.http.request<{ data: BuyerTradeDrop[] }>({ method: 'GET', path: '/v1/buyer/wholesale/drops' });
  }

  /** One drop: its listings once live and your reservations in it. 404 for a drop not open to you. */
  get(dropId: string) {
    return this.http.request<{ data: { drop: BuyerTradeDrop; listings: TradeDropListing[]; reservations: PrebookReservation[]; reservedUnits: number } }>({
      method: 'GET', path: `/v1/buyer/wholesale/drops/${encodeURIComponent(dropId)}`,
    });
  }

  /** Your pre-books: deposit paid, balance, and the balance invoice once the seller released the stock. */
  prebooks() {
    return this.http.request<{ data: BuyerPrebook[] }>({ method: 'GET', path: '/v1/buyer/wholesale/prebooks' });
  }
}
