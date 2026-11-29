import type { HttpClient, IdempotencyOpts, JsonObject, StoreOpts } from './_shared.js';
import type { PrebookStatus, TradeDropAudience, TradeDropKind, TradeDropListing } from './buyer/trade-drops.js';
import type * as Api from '../generated/api-types.js';

export interface WholesaleLine {
  /** Either identifier works. The storefront has the slug; tooling has the id. */
  platformListingId?: string;
  slug?: string;
  quantity: number;
}

// ─── The wholesale store (/v1/wholesale) — types ────────────────────────────
//
// Money is integer CENTS throughout. Scopes: wholesale:read for reads,
// wholesale:write for everything else.

export type WholesalePaymentTerm = 'card' | 'net_terms';
/**
 * Who sees a catalog and its prices. `private` is the pre-1120 name of `invite`, still accepted on writes.
 * public: everyone, prices too · public_prices_private: everyone, prices for approved buyers · private_discoverable:
 * listed in the directory, opened on approval · link: anyone with the URL · invite: named buyers only.
 */
export type CatalogVisibility = 'public' | 'public_prices_private' | 'private_discoverable' | 'link' | 'invite' | 'private';
export type CatalogAutoApprove = 'never' | 'verified' | 'all';
export type TradePriceVisibility = 'everyone' | 'approved';
export type TradeBackorder = 'no' | 'allow' | 'preorder';

/** One level of the trade-terms cascade (item → catalog → profile). null = inherit from the level below. */
export interface TradeTermsFields {
  leadTimeDays?: number | null;
  verifiedOnly?: boolean | null;
  priceVisibility?: TradePriceVisibility | null;
  returnPresetId?: string | null;
  paymentPresetId?: string | null;
  shippingPresetId?: string | null;
  maxPerOrder?: number | null;
  backorder?: TradeBackorder | null;
}

/** A ships-from origin, checked by the shipping validator. */
export interface ShipsFromInput {
  postalCode: string;
  /** ISO 3166-1 alpha-2. */
  country: string;
  city?: string | null;
  region?: string | null;
}

export interface WholesaleInvoiceSettings {
  prefix?: string;
  nextNumber?: number;
  autoSend?: boolean;
  /** Days relative to the due date (negative = before). */
  reminderDays?: number[];
  lateFeeBps?: number | null;
  statementDay?: number | null;
  defaultNetDays?: number;
  ccEmails?: string[];
}

export interface WholesaleBuyerRequirements {
  requireResaleCert?: boolean;
  certStates?: string[];
  requireTaxId?: boolean;
  questions?: Array<{ id: string; label: string; type: 'text' | 'select' | 'number'; options?: string[]; required?: boolean }>;
}

/** Bulk item edit: `items` sets each row; `platformListingIds` + `set` applies the same values to each. */
export interface CatalogItemsBulkUpdate {
  items?: Array<{ platformListingId: string } & CatalogItemTerms>;
  platformListingIds?: string[];
  set?: CatalogItemTerms & { pctOffRetailBps?: number };
}
export type InvoicePaidMethod = 'ach' | 'check' | 'wire' | 'card' | 'other';

/**
 * A store's trade face (X-Storefront-Id; the default store when omitted) and the bottom of the trade-terms cascade:
 * catalogs and items that leave a term empty inherit it. Saving never rewrites catalogs.
 */
export interface WholesaleProfileUpdate extends TradeTermsFields {
  companyName?: string | null;
  /** ≤ 80 characters. */
  tagline?: string | null;
  logoUrl?: string | null;
  bannerUrl?: string | null;
  contactEmail?: string | null;
  yearFounded?: number | null;
  brandsCarried?: string[];
  /** Validated by the shipping validator (400 invalid_ships_from); null clears. */
  shipsFrom?: ShipsFromInput | null;
  /** Deprecated: derived from shipsFrom. */
  shipsFromRegion?: string | null;
  minOrderCents?: number | null;
  minFirstOrderCents?: number | null;
  minReorderCents?: number | null;
  /** CBX rewards on wholesale orders, basis points of the order total (0–2000); null = none. */
  tradeRewardsBps?: number | null;
  minOrderQuantity?: number | null;
  casePack?: number | null;
  /** Deprecated: superseded by paymentPresetId. Without 'net_terms' no buyer can pay on account. */
  paymentTermsOffered?: WholesalePaymentTerm[];
  /** Deprecated: saved into this store's "Wholesale returns" return preset. */
  returnPolicy?: string | null;
  invoicingEnabled?: boolean;
  invoiceSettings?: WholesaleInvoiceSettings;
  directoryListed?: boolean;
  /** WHOLESALE_CATEGORIES ids (GET /v1/wholesale/categories) or "other:<words>", ≤ 12. */
  directoryCategories?: string[];
  directoryBlurb?: string | null;
  requiresBusinessVerification?: boolean;
  buyerRequirements?: WholesaleBuyerRequirements | null;
  /** Accept Crossly Funding: buyers can pay with their funding line. */
  acceptsFunding?: boolean;
}

export interface WholesaleCatalogCreate extends TradeTermsFields {
  name: string;
  slug?: string;
  description?: string;
  visibility?: CatalogVisibility;
  autoApprove?: CatalogAutoApprove;
  /** The catalog-wide MOQ / case pack its items inherit. */
  minOrderQuantity?: number | null;
  casePack?: number | null;
  /** YYYY-MM-DD. */
  restockEta?: string | null;
  minOrderCents?: number;
  requiresBusinessVerification?: boolean;
  coverImageUrl?: string | null;
  /** Advertise in the wholesale directory (never prices or line items). */
  listed?: boolean;
  directoryCategories?: string[];
  shipsFromRegion?: string;
  directoryBlurb?: string;
}

export type WholesaleCatalogUpdate = Partial<Omit<WholesaleCatalogCreate, 'minOrderCents'>> & {
  minOrderCents?: number | null;
  active?: boolean;
};

export interface CatalogItemTerms extends TradeTermsFields {
  /** This catalog's trade price; null = the listing's own price. */
  wholesalePriceCents?: number | null;
  minOrderQuantity?: number | null;
  casePack?: number | null;
  /** YYYY-MM-DD. */
  restockEta?: string | null;
}

export interface VolumeTierInput {
  /** At least 2. */
  minQuantity: number;
  unitPriceCents: number;
}

export interface WholesaleTermsInput {
  /** 0-120 days to pay an on-account invoice. */
  netDays: number;
  /** The most the buyer may owe you at once; null = no limit. */
  creditLimitCents?: number | null;
  /** Their negotiated rate, basis points (≤ 5000). */
  discountPercentBps?: number;
  active?: boolean;
}

export interface WholesaleInvoiceQuery {
  status?: 'open' | 'partial' | 'overdue' | 'paid' | 'void' | 'unpaid';
  buyerUserId?: string;
  limit?: number;
}

type Who = { buyerUserId: string } | { email: string };

const enc = encodeURIComponent;

/** bulkTiers' result. A named type: the parity scanner reads `request<…>` and stops at the first `>`. */
export type BulkTiersResult = Api.CreateWholesaleTierBulkResponseData;
/** updateCatalogItems' result: ids asked for but not in the catalog come back in `missing`. */
export type CatalogItemsBulkResult = Api.UpdateWholesaleCatalogItemResponseData;

// ─── Wholesale pricing ──────────────────────────────────────────────────────
//
// What a given buyer pays at a given quantity, once volume breaks and any
// negotiated account rate have been applied.
//
// `appliedSteps` is the point of the response: a trade buyer's first question
// about a quoted number is why it is that number, and a price nobody can
// explain is a price nobody trusts. Show the steps rather than a "you saved
// 22%" claim nobody can check.

export class WholesaleResource {
  constructor(private http: HttpClient) {}

  /** Price one line. Works signed-out — anonymous callers get list + tiers. */
  quote(line: WholesaleLine) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/shop/wholesale/quote',
      body: line,
    });
  }

  /**
   * Price a whole order sheet in one call.
   *
   * `subtotalCents` is summed from the same per-line numbers returned above
   * it, never re-derived — a total that disagrees with its own lines destroys
   * confidence in both. `blockedByMinimum` names lines under the seller's
   * minimum order so a checkout can stop rather than silently charge.
   */
  quoteBatch(lines: WholesaleLine[]) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/shop/wholesale/quote-batch',
      body: { lines },
    });
  }

  // ─── The seller's wholesale store ─────────────────────────────────────────

  /** Setup checklist, 30-day wholesale revenue, open orders, outstanding invoices, buyers, pending requests. */
  overview() {
    return this.http.request<Api.GetWholesaleOverviewResponse>({ method: 'GET', path: `/v1/wholesale/overview` });
  }

  getProfile() {
    return this.http.request<Api.GetWholesaleProfileResponse>({ method: 'GET', path: `/v1/wholesale/profile` });
  }

  updateProfile(body: WholesaleProfileUpdate, opts: IdempotencyOpts = {}) {
    return this.http.request<Api.UpdateWholesaleProfileResponse>({ method: 'PUT', path: `/v1/wholesale/profile`, body, idempotencyKey: opts.idempotencyKey });
  }

  listCatalogs() {
    return this.http.request<Api.ListWholesaleCatalogsResponse>({ method: 'GET', path: `/v1/wholesale/catalogs` });
  }

  createCatalog(body: WholesaleCatalogCreate, opts: IdempotencyOpts = {}) {
    return this.http.request<Api.CreateWholesaleCatalogResponse>({ method: 'POST', path: `/v1/wholesale/catalogs`, body, idempotencyKey: opts.idempotencyKey });
  }

  updateCatalog(catalogId: string, body: WholesaleCatalogUpdate) {
    return this.http.request<Api.CreateWholesaleCatalogResponse>({ method: 'PATCH', path: `/v1/wholesale/catalogs/${enc(catalogId)}`, body });
  }

  deleteCatalog(catalogId: string) {
    return this.http.request<{ data: { ok: true } }>({ method: 'DELETE', path: `/v1/wholesale/catalogs/${enc(catalogId)}` });
  }

  /** Items in merchandising order with retail + trade price, MOQ, case pack and quantity breaks. */
  listCatalogItems(catalogId: string) {
    return this.http.request<Api.ListWholesaleCatalogItemsResponse>({ method: 'GET', path: `/v1/wholesale/catalogs/${enc(catalogId)}/items` });
  }

  /**
   * Add your Crossly listings (≤ 500); items already in the catalog get their terms updated. `source: 'vault'` sells
   * the item from its units in the Crossly vault (a wholesale order of it ships from the vault); it needs one there.
   */
  addCatalogItems(
    catalogId: string,
    items: Array<{ platformListingId: string; source?: 'listing' | 'vault' } & CatalogItemTerms>,
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<Api.CreateWholesaleCatalogItemResponse>({
      method: 'POST', path: `/v1/wholesale/catalogs/${enc(catalogId)}/items`, body: { items }, idempotencyKey: opts.idempotencyKey,
    });
  }

  updateCatalogItem(catalogId: string, platformListingId: string, body: CatalogItemTerms) {
    return this.http.request<{ data: { ok: true } }>({ method: 'PATCH', path: `/v1/wholesale/catalogs/${enc(catalogId)}/items/${enc(platformListingId)}`, body });
  }

  /** Many items at once (grid edit, bulk fill; `set.pctOffRetailBps` prices each from its retail price). */
  updateCatalogItems(catalogId: string, body: CatalogItemsBulkUpdate, opts: IdempotencyOpts = {}) {
    return this.http.request<Api.UpdateWholesaleCatalogItemResponse>({
      method: 'PATCH', path: `/v1/wholesale/catalogs/${enc(catalogId)}/items`, body, idempotencyKey: opts.idempotencyKey,
    });
  }

  /** The 7-step setup checklist for a store. */
  setupSteps() {
    return this.http.request<Api.ListWholesaleSetupStepsResponse>({ method: 'GET', path: `/v1/wholesale/setup-steps` });
  }

  /** Check a ships-from origin without saving it (400 invalid_ships_from, 422 embargoed). */
  validateShipsFrom(body: ShipsFromInput) {
    return this.http.request<Api.CreateWholesaleProfileShipsFromValidateResponse>({ method: 'POST', path: `/v1/wholesale/profile/ships-from/validate`, body });
  }

  /** The wholesale category taxonomy (groups + ids). */
  categories() {
    return this.http.request<Api.GetWholesaleCategoryResponse>({ method: 'GET', path: `/v1/wholesale/categories` });
  }

  /** Resolved trade terms with each value's source, plus the policies they resolve to. */
  previewTerms(params: { catalogId?: string; platformListingId?: string; storefrontId?: string } = {}) {
    return this.http.request<Api.GetWholesaleTermPreviewResponse>({ method: 'GET', path: `/v1/wholesale/terms/preview`, query: params });
  }

  removeCatalogItem(catalogId: string, platformListingId: string) {
    return this.http.request<{ data: { ok: true } }>({ method: 'DELETE', path: `/v1/wholesale/catalogs/${enc(catalogId)}/items/${enc(platformListingId)}` });
  }

  /** Merchandising order, first to last; items left out keep their order after these. */
  reorderCatalogItems(catalogId: string, platformListingIds: string[]) {
    return this.http.request<Api.ListWholesaleCatalogItemsResponse>({ method: 'PUT', path: `/v1/wholesale/catalogs/${enc(catalogId)}/items/order`, body: { platformListingIds } });
  }

  /** Company details and terms, then every item with retail/trade price, minimum, case pack and breaks. */
  lineSheet(catalogId: string) {
    return this.http.request<Api.GetWholesaleCatalogLineSheetResponse>({ method: 'GET', path: `/v1/wholesale/catalogs/${enc(catalogId)}/line-sheet` });
  }

  /** The catalog's buyer link (null until you have a shop username), to share or print as a QR code. */
  catalogShare(catalogId: string) {
    return this.http.request<{ data: { catalogId: string; url: string | null } }>({ method: 'GET', path: `/v1/wholesale/catalogs/${enc(catalogId)}/share` });
  }

  /** Replace one listing's quantity breaks (each cheaper than the last and than list); [] removes them. */
  setTiers(platformListingId: string, tiers: VolumeTierInput[], opts: IdempotencyOpts = {}) {
    return this.http.request<Api.UpdateWholesaleListingTierResponse>({
      method: 'PUT', path: `/v1/wholesale/listings/${enc(platformListingId)}/tiers`, body: { tiers }, idempotencyKey: opts.idempotencyKey,
    });
  }

  /** One percent-off ladder (discountBps per break) applied to many listings, each from its own price. */
  bulkTiers(platformListingIds: string[], breaks: Array<{ minQuantity: number; discountBps: number }>, opts: IdempotencyOpts = {}) {
    return this.http.request<Api.CreateWholesaleTierBulkResponse>({
      method: 'POST', path: `/v1/wholesale/tiers/bulk`, body: { platformListingIds, breaks }, idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Buyers asking to open your private / trade-only catalogs. */
  listRequests(params: { status?: 'pending' | 'all' } = {}) {
    return this.http.request<Api.ListWholesaleRequestsResponse>({ method: 'GET', path: `/v1/wholesale/requests`, query: params });
  }

  decideRequest(requestId: string, body: { decision: 'approve' | 'decline'; declineReason?: string; groupId?: string; catalogIds?: string[] }, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: { status: string; grantId: string | null } }>({
      method: 'POST', path: `/v1/wholesale/requests/${enc(requestId)}/decide`, body, idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Trade buyers with catalogs, groups, terms, balance, spend and verification status. */
  listBuyers() {
    return this.http.request<Api.ListWholesaleBuyersResponse>({ method: 'GET', path: `/v1/wholesale/buyers` });
  }

  inviteBuyer(body: { email: string; catalogIds: string[] }, opts: IdempotencyOpts = {}) {
    return this.http.request<Api.CreateWholesaleBuyerInviteResponse>({
      method: 'POST', path: `/v1/wholesale/buyers/invite`, body, idempotencyKey: opts.idempotencyKey,
    });
  }

  /**
   * Email a pending catalog invite again (an invited address with no Crossly account yet). `grantId` is a
   * `catalogs[].grantId` from listBuyers(). One send per invite every 15 minutes: a 429 inside that window.
   */
  resendCatalogInvite(catalogId: string, grantId: string, opts: IdempotencyOpts & StoreOpts = {}) {
    return this.http.request<{ data: { grantId: string; resent: true; nextResendAt: string } }>({
      method: 'POST',
      path: `/v1/wholesale/catalogs/${enc(catalogId)}/access/${enc(grantId)}/resend`,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  /** Revoke one buyer's access to this ONE catalog (removeBuyer revokes every catalog). */
  revokeCatalogAccess(catalogId: string, grantId: string, opts: IdempotencyOpts & StoreOpts = {}) {
    return this.http.request<{ data: { grantId: string; revoked: true } }>({
      method: 'DELETE',
      path: `/v1/wholesale/catalogs/${enc(catalogId)}/access/${enc(grantId)}`,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  /** Revoke every catalog grant a buyer (or invited email) has. */
  removeBuyer(who: Who) {
    return this.http.request<Api.CreateWholesaleBuyerRemoveResponse>({ method: 'POST', path: `/v1/wholesale/buyers/remove`, body: who });
  }

  setTerms(buyerUserId: string, body: WholesaleTermsInput, opts: IdempotencyOpts = {}) {
    return this.http.request<Api.UpdateWholesaleBuyerTermResponse>({
      method: 'PUT', path: `/v1/wholesale/buyers/${enc(buyerUserId)}/terms`, body, idempotencyKey: opts.idempotencyKey,
    });
  }

  removeTerms(buyerUserId: string) {
    return this.http.request<{ data: { ok: true } }>({ method: 'DELETE', path: `/v1/wholesale/buyers/${enc(buyerUserId)}/terms` });
  }

  listGroups() {
    return this.http.request<Api.ListWholesaleGroupsResponse>({ method: 'GET', path: `/v1/wholesale/groups` });
  }

  createGroup(body: { name: string; discountPercentBps: number }, opts: IdempotencyOpts = {}) {
    return this.http.request<Api.CreateWholesaleGroupResponse>({ method: 'POST', path: `/v1/wholesale/groups`, body, idempotencyKey: opts.idempotencyKey });
  }

  updateGroup(groupId: string, body: { name?: string; discountPercentBps?: number; active?: boolean }) {
    return this.http.request<Api.CreateWholesaleGroupResponse>({ method: 'PATCH', path: `/v1/wholesale/groups/${enc(groupId)}`, body });
  }

  deleteGroup(groupId: string) {
    return this.http.request<{ data: { ok: true } }>({ method: 'DELETE', path: `/v1/wholesale/groups/${enc(groupId)}` });
  }

  addGroupMember(groupId: string, who: Who, opts: IdempotencyOpts = {}) {
    return this.http.request<Api.CreateWholesaleGroupMemberResponse>({
      method: 'POST', path: `/v1/wholesale/groups/${enc(groupId)}/members`, body: who, idempotencyKey: opts.idempotencyKey,
    });
  }

  removeGroupMember(groupId: string, buyerUserId: string) {
    return this.http.request<{ data: { ok: true } }>({ method: 'DELETE', path: `/v1/wholesale/groups/${enc(groupId)}/members/${enc(buyerUserId)}` });
  }

  /** Orders priced through your trade terms or placed on account. */
  listOrders() {
    return this.http.request<Api.ListWholesaleOrdersResponse>({ method: 'GET', path: `/v1/wholesale/orders` });
  }

  listInvoices(params: WholesaleInvoiceQuery = {}) {
    return this.http.request<Api.ListWholesaleInvoicesResponse>({ method: 'GET', path: `/v1/wholesale/invoices`, query: params });
  }

  getInvoice(invoiceId: string) {
    return this.http.request<Api.WholesaleInvoiceResponse>({ method: 'GET', path: `/v1/wholesale/invoices/${enc(invoiceId)}` });
  }

  /** Record a payment received directly; omit amountCents for the whole balance. */
  markInvoicePaid(invoiceId: string, body: { method: InvoicePaidMethod; reference?: string; amountCents?: number }, opts: IdempotencyOpts = {}) {
    return this.http.request<Api.WholesaleInvoiceResponse>({
      method: 'POST', path: `/v1/wholesale/invoices/${enc(invoiceId)}/mark-paid`, body, idempotencyKey: opts.idempotencyKey,
    });
  }

  sendInvoice(invoiceId: string) {
    return this.http.request<Api.CreateWholesaleInvoiceSendResponse>({ method: 'POST', path: `/v1/wholesale/invoices/${enc(invoiceId)}/send` });
  }

  voidInvoice(invoiceId: string) {
    return this.http.request<Api.WholesaleInvoiceResponse>({ method: 'POST', path: `/v1/wholesale/invoices/${enc(invoiceId)}/void` });
  }

  /** W5: a credit note on an on-account invoice, at most the balance due. Not a refund: it lowers what is owed. */
  creditNote(
    invoiceId: string,
    body: { amountCents: number; reason: 'short_shipment' | 'damaged' | 'pricing_error' | 'returned' | 'goodwill' | 'other'; note?: string },
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<Api.CreateWholesaleInvoiceCreditNoteResponse>({
      method: 'POST', path: `/v1/wholesale/invoices/${enc(invoiceId)}/credit-notes`, body, idempotencyKey: opts.idempotencyKey,
    });
  }

  /** W5: write off what is left on an invoice (it closes as written_off). */
  writeOff(invoiceId: string, body: { note?: string } = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<Api.WholesaleInvoiceResponse>({
      method: 'POST', path: `/v1/wholesale/invoices/${enc(invoiceId)}/write-off`, body, idempotencyKey: opts.idempotencyKey,
    });
  }

  /** W5: add your late fee (invoice settings lateFeeBps) by hand, once. */
  lateFee(invoiceId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<Api.WholesaleInvoiceResponse>({
      method: 'POST', path: `/v1/wholesale/invoices/${enc(invoiceId)}/late-fee`, idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Buyers' requests for a quote (RFQ). status: open | all | requested | answered | accepted | declined | withdrawn | expired. */
  listQuotes(params: { status?: string } = {}) {
    return this.http.request<Api.ListWholesaleQuotesResponse>({ method: 'GET', path: `/v1/wholesale/quotes`, query: params });
  }

  getQuote(quoteId: string) {
    return this.http.request<Api.WholesaleQuoteResponse>({ method: 'GET', path: `/v1/wholesale/quotes/${enc(quoteId)}` });
  }

  /** Answer (or revise) a quote: a unit price in cents per item you quote, an ISO expiresAt (at most 90 days out). */
  answerQuote(quoteId: string, body: { items: Array<{ itemId: string; unitPriceCents: number }>; expiresAt: string; note?: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<Api.WholesaleQuoteResponse>({
      method: 'POST', path: `/v1/wholesale/quotes/${enc(quoteId)}/answer`, body, idempotencyKey: opts.idempotencyKey,
    });
  }

  declineQuote(quoteId: string, body: { reason?: string } = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<Api.WholesaleQuoteResponse>({
      method: 'POST', path: `/v1/wholesale/quotes/${enc(quoteId)}/decline`, body, idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Buyers' freight (LTL) quote requests for orders over your pallet threshold. */
  listFreightRequests() {
    return this.http.request<Api.ListWholesaleFreightRequestsResponse>({ method: 'GET', path: `/v1/wholesale/freight-requests` });
  }

  answerFreightRequest(requestId: string, body: { quotedCents: number; note?: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<Api.CreateWholesaleFreightRequestAnswerResponse>({
      method: 'POST', path: `/v1/wholesale/freight-requests/${enc(requestId)}/answer`, body, idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Trade drops and pre-books (W4): drops released only to your trade buyers or a catalog's audience. */
  tradeDrops(params: { status?: 'draft' | 'scheduled' | 'live' | 'sold_out' | 'ended' | 'cancelled' } = {}) {
    return this.http.request<{ data: TradeDrop[] }>({ method: 'GET', path: '/v1/wholesale/drops', query: params });
  }

  /** One trade drop with its listings and, for a pre-book, every reservation. */
  tradeDrop(dropId: string) {
    return this.http.request<{ data: { drop: TradeDrop; listings: TradeDropListing[]; reservations: TradeDropReservation[] } }>({
      method: 'GET', path: `/v1/wholesale/drops/${enc(dropId)}`,
    });
  }

  /** A draft trade drop. A pre-book needs depositBps and shipBy; its listings become pre-orders at that deposit. */
  createTradeDrop(body: TradeDropCreate, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: TradeDrop }>({ method: 'POST', path: '/v1/wholesale/drops', body, idempotencyKey: opts.idempotencyKey });
  }

  /** Edit, schedule (status 'scheduled') or cancel a trade drop. A live drop can only be cancelled or have endsAt / perCustomerLimit changed. */
  updateTradeDrop(dropId: string, body: TradeDropUpdate, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: TradeDrop }>({ method: 'PATCH', path: `/v1/wholesale/drops/${enc(dropId)}`, body, idempotencyKey: opts.idempotencyKey });
  }

  /** Release a live pre-book: every reserved balance becomes an invoice on account, and the drop ends. Safe to retry. */
  releaseTradeDrop(dropId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<Api.CreateWholesaleDropReleaseResponse>({
      method: 'POST', path: `/v1/wholesale/drops/${enc(dropId)}/release`, idempotencyKey: opts.idempotencyKey,
    });
  }

  /** How many units of an inventory item are held back for wholesale, and what retail channels advertise. */
  getReserve(inventoryItemId: string) {
    return this.http.request<{ data: WholesaleReserve }>({ method: 'GET', path: `/v1/wholesale/reserve/${enc(inventoryItemId)}` });
  }

  /** Reserve N units for wholesale: retail channels advertise the rest and come down when only the reserve is left. 0 clears it. */
  setReserve(inventoryItemId: string, units: number, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: WholesaleReserve }>({
      method: 'PUT', path: `/v1/wholesale/reserve/${enc(inventoryItemId)}`, body: { units }, idempotencyKey: opts.idempotencyKey,
    });
  }
}

/** GET/PUT /v1/wholesale/reserve/:inventoryItemId. */
export interface WholesaleReserve {
  inventoryItemId: string;
  title: string | null;
  quantityAvailable: number;
  wholesaleReserve: number;
  retailAvailable: number;
}

/** POST /v1/wholesale/drops. Money in cents; depositBps 100-9900; shipBy YYYY-MM-DD; listingIds are your listing ids. */
export interface TradeDropCreate {
  name: string;
  dropAt: string;
  audience: TradeDropAudience;
  /** Required when audience is 'catalog'. */
  audienceCatalogId?: string | null;
  kind?: TradeDropKind;
  depositBps?: number | null;
  shipBy?: string | null;
  balanceNetDays?: number | null;
  perCustomerLimit?: number | null;
  endsAt?: string | null;
  description?: string | null;
  coverImageUrl?: string | null;
  listingIds?: string[];
  /** Or your Crossly listing rows (platform listing ids) instead of listingIds. */
  platformListingIds?: string[];
}

export type TradeDropUpdate = Partial<Omit<TradeDropCreate, 'kind'>> & { status?: 'draft' | 'scheduled' | 'cancelled' };

export interface TradeDropReservationTotals {
  reservations: number;
  buyers: number;
  units: number;
  depositCents: number;
  balanceCents: number;
  awaitingRelease: number;
}

export interface TradeDrop {
  id: string;
  name: string;
  description: string | null;
  status: string;
  audience: TradeDropAudience;
  audienceCatalogId: string | null;
  catalogName: string | null;
  dropKind: TradeDropKind;
  depositBps: number | null;
  shipBy: string | null;
  balanceNetDays: number | null;
  perCustomerLimit: number | null;
  dropAt: string;
  endsAt: string | null;
  releasedAt: string | null;
  platformListingIds: string[] | null;
  listingCount: number;
  /** Present on list and detail reads. */
  reservations?: TradeDropReservationTotals;
}

export interface TradeDropReservation {
  id: string;
  dropId: string;
  buyerUserId: string;
  buyerName: string | null;
  buyerEmail: string | null;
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
