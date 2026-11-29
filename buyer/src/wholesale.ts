/**
 * Wholesale buying (docs/TRADE-PLATFORM.md W3): quotes (RFQ), saved order sheets, reorder, CSV / PO validation,
 * the wholesale view of the cart, suppliers and the aged statement.
 *
 * NOTHING HERE SPENDS MONEY. `acceptQuote` fills the cart at the quoted prices; paying is checkout on Crossly.
 * Money is integer CENTS throughout.
 */
import type { BuyerHttpClient } from './client.js';
import type { JsonObject } from './types.js';
import type { IdempotencyOpts } from './resources.js';

const enc = encodeURIComponent;

export interface QuoteRequestItem {
  platformListingId: string;
  listingVariantId?: string;
  quantity: number;
  /** What you hope to pay per unit, in cents. */
  targetUnitPriceCents?: number;
}

export interface OrderSheetLine {
  platformListingId: string;
  listingVariantId?: string | null;
  catalogId?: string | null;
  quantity: number;
}

export class WholesaleResource {
  constructor(private http: BuyerHttpClient) {}

  /** Your quote requests. `status`: open | all | requested | answered | accepted | declined | withdrawn | expired. */
  quotes(params: { status?: string } = {}) {
    return this.http.request<{ data: JsonObject[] }>({ method: 'GET', path: '/v1/buyer/wholesale/quotes', query: params });
  }

  /** Ask one seller for a quote (every item must be theirs). */
  requestQuote(body: { items: QuoteRequestItem[]; catalogId?: string; note?: string; poReference?: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: JsonObject }>({ method: 'POST', path: '/v1/buyer/wholesale/quotes', body, idempotencyKey: opts.idempotencyKey });
  }

  quote(id: string) {
    return this.http.request<{ data: JsonObject }>({ method: 'GET', path: `/v1/buyer/wholesale/quotes/${enc(id)}` });
  }

  /** Accept an answered quote: its priced items go into your cart locked at the quoted prices until expiry. */
  acceptQuote(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: JsonObject }>({ method: 'POST', path: `/v1/buyer/wholesale/quotes/${enc(id)}/accept`, idempotencyKey: opts.idempotencyKey });
  }

  withdrawQuote(id: string) {
    return this.http.request<{ data: JsonObject }>({ method: 'POST', path: `/v1/buyer/wholesale/quotes/${enc(id)}/withdraw` });
  }

  /** Saved order sheets. */
  orderSheets() {
    return this.http.request<{ data: JsonObject[] }>({ method: 'GET', path: '/v1/buyer/wholesale/order-sheets' });
  }

  /** One sheet priced today, with stock and flags. */
  orderSheet(id: string) {
    return this.http.request<{ data: JsonObject }>({ method: 'GET', path: `/v1/buyer/wholesale/order-sheets/${enc(id)}` });
  }

  createOrderSheet(body: { name: string; lines: OrderSheetLine[]; catalogId?: string | null; poReference?: string | null; note?: string | null }) {
    return this.http.request<{ data: JsonObject }>({ method: 'POST', path: '/v1/buyer/wholesale/order-sheets', body });
  }

  updateOrderSheet(id: string, body: Partial<{ name: string; lines: OrderSheetLine[]; catalogId: string | null; poReference: string | null; note: string | null }>) {
    return this.http.request<{ data: JsonObject }>({ method: 'PATCH', path: `/v1/buyer/wholesale/order-sheets/${enc(id)}`, body });
  }

  deleteOrderSheet(id: string) {
    return this.http.request<{ data: JsonObject }>({ method: 'DELETE', path: `/v1/buyer/wholesale/order-sheets/${enc(id)}` });
  }

  /** Your past wholesale orders. */
  orders() {
    return this.http.request<{ data: JsonObject[] }>({ method: 'GET', path: '/v1/buyer/wholesale/orders' });
  }

  /** Buy again: a past order as order-sheet lines at the same quantities, priced today. */
  reorder(id: string) {
    return this.http.request<{ data: JsonObject }>({ method: 'GET', path: `/v1/buyer/wholesale/reorder/${enc(id)}` });
  }

  /** Match parsed CSV / PO rows to a catalog by SKU. */
  validateUpload(body: { catalogId: string; rows: Array<{ line: number; sku: string; quantity: number }> }) {
    return this.http.request<{ data: JsonObject }>({ method: 'POST', path: '/v1/buyer/wholesale/upload/validate', body });
  }

  /** Your cart grouped per seller: trade terms, minimum progress, violations, PO, checkout options. */
  cart() {
    return this.http.request<{ data: JsonObject }>({ method: 'GET', path: '/v1/buyer/wholesale/cart' });
  }

  setPoReference(body: { sellerUserId: string; poReference: string }) {
    return this.http.request<{ data: JsonObject }>({ method: 'PUT', path: '/v1/buyer/wholesale/cart/po', body });
  }

  /** Your freight (LTL) quote requests, with the seller's figure once quoted. */
  freightRequests() {
    return this.http.request<{ data: JsonObject[] }>({ method: 'GET', path: '/v1/buyer/wholesale/freight-requests' });
  }

  /** Ask a seller to quote freight for their lines in your cart (over their pallet threshold). */
  requestFreightQuote(body: {
    sellerUserId: string;
    weightLbs?: number;
    shipTo?: { postalCode: string; country: string; city?: string; region?: string; liftgate?: boolean; dock?: boolean };
    note?: string;
  }) {
    return this.http.request<{ data: JsonObject }>({ method: 'POST', path: '/v1/buyer/wholesale/freight-requests', body });
  }

  /** A store catalog's application form: the seller's requirements and your business info pre-filled. */
  applicationForm(storeSlug: string, catalogSlug: string) {
    return this.http.request<{ data: JsonObject }>({ method: 'GET', path: `/v1/buyer/wholesale/catalogs/${enc(storeSlug)}/${enc(catalogSlug)}/apply` });
  }

  /** Apply to a store catalog; the seller's requirements (certificate, tax id, questions) are enforced. */
  applyToCatalog(
    storeSlug: string,
    catalogSlug: string,
    body: {
      message?: string;
      answers?: Array<{ id: string; value: string }>;
      resaleCertUrl?: string | null;
      resaleCertState?: string | null;
      taxId?: string | null;
      businessInfo?: Record<string, string>;
    },
  ) {
    return this.http.request<{ data: { outcome: string } }>({ method: 'POST', path: `/v1/buyer/wholesale/catalogs/${enc(storeSlug)}/${enc(catalogSlug)}/apply`, body });
  }

  /** The sellers you trade with and your terms with each. */
  suppliers() {
    return this.http.request<{ data: JsonObject[] }>({ method: 'GET', path: '/v1/buyer/wholesale/suppliers' });
  }

  /** Open balances per seller in aging buckets. */
  statement() {
    return this.http.request<{ data: JsonObject[] }>({ method: 'GET', path: '/v1/buyer/wholesale/statement' });
  }

  /** W5: what paying an on-account invoice costs now (balance, early-pay discount, minimum part payment, methods). */
  invoicePayQuote(invoiceId: string) {
    return this.http.request<{ data: JsonObject }>({ method: 'GET', path: `/v1/buyer/wholesale/invoices/${enc(invoiceId)}/pay-quote` });
  }

  /** W5: a hosted payment page for an invoice, all or part of it, by card or ACH. Nothing is charged until the person completes it. */
  invoicePayLink(invoiceId: string, body: { amountCents?: number; method?: 'card' | 'ach' } = {}) {
    return this.http.request<{ data: { url: string; sessionId: string; amountCents: number; earlyPayDiscountCents: number } }>({ method: 'POST', path: `/v1/buyer/wholesale/invoices/${enc(invoiceId)}/pay-link`, body });
  }
}
