import type { HttpClient, IdempotencyOpts, JsonObject, PaginationParams, Platform } from './_shared.js';
import { OrderCancelRequestsResource } from './order-cancel-requests.js';
import { OrderChatResource } from './order-chat.js';
import type { OrderRefund, OrderRefundOptions } from './order-refund-types.js';
import { OrderTrackingResource } from './order-tracking.js';
import { OrdersBulkResource } from './orders-bulk.js';
import { OrdersShipGroupsResource } from './orders-ship-groups.js';
import { PlatformLabelResource } from './platform-label.js';
import { PrintStationResource } from './print-station.js';

export type { OrderRefund, OrderRefundOptions } from './order-refund-types.js';
export type { BulkCancelResult, BulkMessageResult, BulkOrderOutcome, BulkStatusResult } from './orders-bulk.js';
export type { ShipGroup, ShipGroupLabelResult, ShipGroupOrder } from './orders-ship-groups.js';
import type { RatesInput, ShippingProtection } from './shipping-add-ons-types.js';
export type { CustomsContentsType, CustomsDeclarationInput, CustomsItem, EelPfcCode, RatesInput, ShippingAddOns, ShippingProtection, ShippingSignature } from './shipping-add-ons-types.js';

import type { OrderListFilters, OrderRecord, SaleRecord, SchedulePickupInput } from './orders-types.js';
export type { AppShare, OrderBuyerCompany, OrderLineItem, OrderListFilters, OrderRecord, OrderTradeFacts, ReturnCreateInput, ReturnLabel, ReturnReasonCode, ReturnRefundQuote, ReturnRequest, ReturnUpdateInput, SaleRecord, SchedulePickupInput } from './orders-types.js';

export class OrdersResource {
  constructor(private http: HttpClient) {}

  /** `updatedSince` (ISO 8601): only orders created or changed since then, for polling. `details: 'pending'`: only
   * sales whose price and buyer have not loaded yet; `unlinked: true`: only sales no listing is linked to.
   * `channel: 'wholesale'`: only trade orders (each carries `purchaseOrderRef` and `trade`, its invoice + terms). */
  list(params: PaginationParams & OrderListFilters = {}) {
    return this.http.request<JsonObject & { data: OrderRecord[] }>({
      method: 'GET',
      path: '/v1/orders',
      query: params,
    });
  }
  get(id: string) {
    return this.http.request<OrderRecord>({ method: 'GET', path: `/v1/orders/${encodeURIComponent(id)}` });
  }
  /**
   * The PARCELS this order shipped in.
   *
   * An order is not always one box: eBay allows a second label, Poshmark sells
   * up to ten additional ones. The order record carries only the primary
   * parcel, so this is the only place the rest are visible.
   *
   * Use `totalLabelCostCents` for cost of sale rather than the order's own
   * label cost — that field holds the PRIMARY parcel only, so a two-parcel
   * order understates by a whole label.
   */
  shipments(id: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/orders/${encodeURIComponent(id)}/shipments`,
    });
  }
  /** Insurance, signature and (across a border) customs starting values for this order's label. */
  shippingProtection(id: string) {
    return this.http.request<ShippingProtection>({ method: 'GET', path: `/v1/orders/${encodeURIComponent(id)}/shipping-protection` });
  }
  /**
   * The parcel Crossly suggests for this order's label. `source: 'learned'` is what this item shipped in its last
   * shipments (median weight, most-used saved box, at least 3; `sampleSize` says how many); else `box` (smallest
   * saved box it fits), `item` (its own size) or `none`.
   */
  suggestedParcel(id: string) {
    return this.http.request<{
      source: 'learned' | 'box' | 'item' | 'none';
      presetId?: string;
      presetName?: string;
      lengthIn?: number;
      widthIn?: number;
      heightIn?: number;
      weightOz?: number;
      sampleSize?: number;
    }>({ method: 'GET', path: `/v1/orders/${encodeURIComponent(id)}/suggested-parcel` });
  }
  /**
   * The pick list: every item to pull for these orders (else every order still to ship), grouped by storage bin in
   * shelf order, "No bin" last. For the printable PDF, GET `/v1/orders/pick-list?format=pdf`.
   */
  pickList(params: { orderIds?: string[]; storefrontId?: string } = {}) {
    return this.http.request<{
      groups: Array<{
        bin: string | null;
        lines: Array<{ orderId: string; orderNumber: string; platform: string; title: string; sku: string | null; quantity: number; buyer: string | null }>;
      }>;
      orderCount: number;
      itemCount: number;
    }>({
      method: 'GET',
      path: '/v1/orders/pick-list',
      query: {
        ...(params.orderIds?.length ? { orderIds: params.orderIds.join(',') } : {}),
        ...(params.storefrontId ? { storefrontId: params.storefrontId } : {}),
      },
    });
  }
  /** Pack mode: does the scanned SKU / item id, or a unit's serial or passport (attached on a match), fit this order? */
  verifyPackScan(id: string, code: string, opts: IdempotencyOpts = {}) {
    type Unit = { unitId: string; serial: string | null; passportCode: string | null; unitsPacked: number };
    type Match = 'sku' | 'custom_label' | 'item_id' | 'serial' | 'passport';
    type Refusal = 'wrong_item' | 'no_item' | 'unit_unavailable' | 'order_complete';
    return this.http.request<
      | { ok: true; orderId: string; matchedBy: Match; title: string; expectedQuantity: number; unit?: Unit }
      | { ok: false; orderId: string; reason: Refusal; expected: { title: string; sku: string | null } | null }
    >({ method: 'POST', path: `/v1/orders/${encodeURIComponent(id)}/pack-scan`, body: { code }, idempotencyKey: opts.idempotencyKey });
  }
  submitTracking(
    id: string,
    /**
     * Marks the order shipped (fires `order.shipped`) and sends the tracking to the
     * marketplace. `carrier` is required by the API. `labelCost`: what you paid for
     * this postage (dollars), counted against the sale's profit.
     */
    body: { trackingNumber: string; carrier: string; labelCost?: number },
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/orders/${encodeURIComponent(id)}/tracking`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * Whether this order can be cancelled and which reason codes the marketplace
   * will accept. Read-only — cancels nothing. Call this BEFORE `cancel` rather
   * than guessing a reason: eBay's eligible set varies per order (an unpaid
   * order offers ORDER_UNPAID, a paid one doesn't), and an unaccepted code is
   * rejected outright.
   */
  cancelEligibility(id: string) {
    return this.http.request<{
      eligible: boolean;
      eligibleCancelReason: string[];
      failureReason: string[];
      source: 'ebay' | 'capability-map' | 'unavailable';
    }>({
      method: 'GET',
      path: `/v1/orders/${encodeURIComponent(id)}/cancel-eligibility`,
    });
  }
  /**
   * Cancel the order on its marketplace.
   *
   * The Crossly-side status flip is unconditional; `platformCancel` reports
   * what actually reached the marketplace (`sent` | `queued` | `failed` |
   * `unsupported` | `no_platform_order_id` | `already_cancelled`). Check it —
   * a 200 does NOT mean the marketplace cancelled anything, and `error`
   * carries the platform's own message when it refused.
   */
  cancel(id: string, body: { reason?: string; recordOnly?: boolean } = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<{
      orderId: string;
      platform: string;
      cancelledInCrossly: boolean;
      platformCancel: string;
      jobId?: string;
      error?: string;
      /** Crossly-marketplace orders: the refund the cancel made (needs orders:refund). */
      refund?: { id?: string; amount: number; currency?: string; totalRefunded?: number; status?: string };
    }>({
      method: 'POST',
      path: `/v1/orders/${encodeURIComponent(id)}/cancel`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * Message the order's buyer on the marketplace. eBay only — every other
   * platform can only reply inside a thread the buyer started (use
   * `comms` for those). The message is mirrored into the Crossly inbox on the
   * same thread the buyer's reply will arrive on.
   */
  messageBuyer(id: string, body: { body: string; subject?: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<{ orderId: string; sent: boolean; platformConversationId: string }>({
      method: 'POST',
      path: `/v1/orders/${encodeURIComponent(id)}/message`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * Buy the carrier label for a Crossly order held at a pickup point (debits the shipping wallet; 402 when short).
   * An order that already has a label is refused with 409 `label_exists` (its `existingLabel` attached) unless
   * `allowSecondLabel: true`, the explicit OK to pay for a second label (the same opt-in as `label`).
   */
  pickupLabel(id: string, opts: IdempotencyOpts & { allowSecondLabel?: boolean } = {}) {
    return this.http.request<{ data: { trackingNumber: string; labelUrl: string } }>({
      method: 'POST',
      path: `/v1/orders/${encodeURIComponent(id)}/pickup-label`,
      ...(opts.allowSecondLabel ? { body: { allowSecondLabel: true } } : {}),
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /**
   * Refund an order in full or in part (`orders:refund`). `amount` is DOLLARS;
   * omit it for everything left, or pass `lineItems` to refund units at the unit
   * price. Never refunds past the order (`refund_exceeds_remaining`) and the
   * same request twice refunds once — pass an idempotencyKey derived from the
   * refund you mean (two deliberate identical partials need two keys).
   * What the order's platform takes (full/partial, its reason keys, a comment)
   * is `refundOptions(id)`; a request outside it fails
   * `partial_refund_unsupported` / `invalid_refund_reason` / `refund_exceeds_item_amount`.
   * Fires `order.refunded`.
   */
  createRefund(
    id: string,
    body: {
      reason: string;
      amount?: number;
      comment?: string;
      lineItems?: Array<{ orderId?: string; quantity: number; amount?: number }>;
    },
    opts: IdempotencyOpts = {},
  ) {
    // `currency` (on OrderRefund) is also what `totalRefunded` and `remaining` are in.
    return this.http.request<OrderRefund & { totalRefunded: number; remaining: number | null; replayed: boolean }>({
      method: 'POST',
      path: `/v1/orders/${encodeURIComponent(id)}/refunds`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * Settle an `unverified` refund — one Crossly could not confirm with the
   * marketplace after its request was interrupted — once you have checked the
   * marketplace. `amount` (dollars): what it actually refunded, if different.
   */
  resolveRefund(
    id: string,
    refundId: string,
    body: { outcome: 'succeeded' | 'failed'; amount?: number; platformRefundId?: string },
  ) {
    return this.http.request<OrderRefund>({
      method: 'POST',
      path: `/v1/orders/${encodeURIComponent(id)}/refunds/${encodeURIComponent(refundId)}/resolve`,
      body,
    });
  }
  /**
   * What a refund on this order may be, from its platform's declared capability:
   * supported, full / partial, what a partial is measured against (`total` or
   * `item`), before shipment, the platform's reason keys (when listed, a
   * refund's reason must be one of them) and whether a comment is sent.
   */
  refundOptions(id: string) {
    return this.http.request<OrderRefundOptions>({
      method: 'GET',
      path: `/v1/orders/${encodeURIComponent(id)}/refund-options`,
    });
  }
  /** Every refund requested on this order (API or cancel), newest first. */
  listRefunds(id: string) {
    return this.http.request<{ data: OrderRefund[] }>({
      method: 'GET',
      path: `/v1/orders/${encodeURIComponent(id)}/refunds`,
    });
  }

  /** @deprecated Use `createRefund` (POST /v1/orders/:id/refunds). Same idempotency + cap now apply here. */
  refund(id: string, body: { amount?: number; reason?: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/orders/${encodeURIComponent(id)}/refund`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  // ─── Bulk order operations ─────────────────────────────────────────────
  bulkDelete(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/orders/bulk-delete',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  bulkMarkShipped(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/orders/bulk-mark-shipped',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  bulkMarkDisputed(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/orders/bulk-mark-disputed',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  bulkExport(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/orders/bulk-export',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  // ─── Single-order verb endpoints ───────────────────────────────────────
  updateOrder(id: string, body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PATCH',
      path: `/v1/orders/${encodeURIComponent(id)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  dispute(id: string, body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/orders/${encodeURIComponent(id)}/dispute`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Quote a label. Insurance / signature / customs are priced into every rate; omitted = the store's rules. */
  rates(id: string, body: RatesInput | JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/orders/${encodeURIComponent(id)}/rates`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * Buy a Crossly Shipping label: `{ rateId, labelSize?, acceptDrift?, allowSecondLabel? }`. An order that already
   * has a label is refused with 409 `label_exists` (its `existingLabel` attached) unless `allowSecondLabel: true`,
   * the explicit OK to pay for a second label.
   */
  label(id: string, body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/orders/${encodeURIComponent(id)}/label`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * Void the order's unused Crossly Shipping label: the wallet charge is owed
   * back in full (markup included) and the order returns to needs_fulfillment.
   * The credit is held as pending (`refundPendingCents`, `refundedCents` 0)
   * until Crossly releases it to the shipping wallet.
   * Refused with `label_already_scanned` once the carrier has the parcel,
   * `void_window_passed` after 30 days, `no_label` when there is none.
   * `tracking.outcome` says what happens to tracking the marketplace already
   * has: `not_submitted`, `removal_queued`, `replace_on_next_label`, or
   * `update_manually` (update it on the marketplace; `platformOrderUrl` links
   * there). Safe to repeat: a second call returns `alreadyVoided: true`.
   */
  voidLabel(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<{
      orderId: string;
      alreadyVoided: boolean;
      /** Credited to the shipping wallet, cents. 0 while the credit is held. */
      refundedCents: number;
      /** Owed to the shipping wallet but held as pending (not spendable yet), cents. */
      refundPendingCents: number;
      /** needs_fulfillment for an order that was waiting on the label. */
      status: string;
      voidedTrackingNumber: string | null;
      tracking: {
        platform: string;
        platformName: string;
        outcome: 'not_submitted' | 'removal_queued' | 'replace_on_next_label' | 'update_manually';
        message: string;
        platformOrderUrl: string | null;
      };
    }>({
      method: 'POST',
      path: `/v1/orders/${encodeURIComponent(id)}/label/void`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  pullPlatformLabel(id: string, body: JsonObject = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/orders/${encodeURIComponent(id)}/pull-platform-label`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Marketplace-issued labels, one set of calls for every platform (`/v1/orders/:id/platform-label/*`). */
  get platformLabel(): PlatformLabelResource {
    return new PlatformLabelResource(this.http);
  }
  /** The marketplace's per-order buyer chat, where its order-chat capability allows (`/v1/orders/:id/order-chat`). */
  get orderChat(): OrderChatResource {
    return new OrderChatResource(this.http);
  }
  /** Labels to your print agent and weights off your scale (audit4 D6). */
  get printStation(): PrintStationResource { return new PrintStationResource(this.http); }
  /** Message buyers, mark delivered/completed, reprint labels, cancel — on a selection of orders. */
  get bulk(): OrdersBulkResource { return new OrdersBulkResource(this.http); }
  /** Ship together: unshipped orders to one buyer/address as one parcel with one label (`/v1/orders/ship-groups`). */
  get shipGroups(): OrdersShipGroupsResource { return new OrdersShipGroupsResource(this.http); }
  /** A buyer's cancel request on an order: list the open ones, read one, approve or decline it (`/v1/orders/:id/cancel-request`). */
  get cancelRequests(): OrderCancelRequestsResource { return new OrderCancelRequestsResource(this.http); }
  /** Tracking already on the marketplace: `correct` a wrong number (`/v1/orders/:id/correct-tracking`). */
  get tracking(): OrderTrackingResource {
    return new OrderTrackingResource(this.http);
  }
  /** @deprecated Use platformLabel.state. Whatnot order: the shipment (package, label, tracking). */
  whatnotShipment(id: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/orders/${encodeURIComponent(id)}/whatnot/shipment`,
    });
  }
  /** @deprecated Use platformLabel.quotePackage. Whatnot order: what a package change would cost, in cents. */
  quoteWhatnotPackage(id: string, body: JsonObject) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/orders/${encodeURIComponent(id)}/whatnot/package/quote`,
      body,
    });
  }
  /** @deprecated Use platformLabel.updatePackage. Whatnot order: save weight (oz) + box (in). */
  updateWhatnotPackage(id: string, body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/orders/${encodeURIComponent(id)}/whatnot/package`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** @deprecated Use platformLabel.purchase. Whatnot order: generate the label and record it on the order. */
  generateWhatnotLabel(id: string, body: JsonObject = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/orders/${encodeURIComponent(id)}/whatnot/label`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * Link an UNMATCHED sale (its listing is an auto-created external-sale stub)
   * to one of your listings: re-points the sale + order, archives the stub,
   * marks the listing sold (quantity-aware) and delists it everywhere else
   * once no unit is left. `platformListingId` picks which of the listing's
   * rows on the order's platform, when it has several. 409 if already linked.
   */
  linkListing(id: string, body: { listingId: string; platformListingId?: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/orders/${encodeURIComponent(id)}/link-listing`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** @deprecated Use platformLabel.packingSlip. Whatnot order: a fresh link to Whatnot's packing slip PDF. */
  whatnotPackingSlip(id: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/orders/${encodeURIComponent(id)}/whatnot/packing-slip`,
    });
  }
  /**
   * The order's shipping label as a PDF ready to print: cropped to the label,
   * turned upright, fitted to `size` ('4x6' default, 'letter', 'a4', 'native').
   * `flip` turns it a half turn; `parcelId` picks a parcel other than the primary.
   */
  printLabel(id: string, opts: { size?: '4x6' | 'letter' | 'a4' | 'native'; flip?: boolean; parcelId?: string } = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/orders/${encodeURIComponent(id)}/label/print`,
      query: {
        ...(opts.size ? { size: opts.size } : {}),
        ...(opts.flip ? { flip: '1' } : {}),
        ...(opts.parcelId ? { parcelId: opts.parcelId } : {}),
      },
    });
  }
  packingSlip(id: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/orders/${encodeURIComponent(id)}/packing-slip`,
    });
  }
  /**
   * Proof-of-delivery evidence for an "it never arrived" dispute.
   *
   * Built from the carrier's own scan record — the delivery scan with its
   * date and location, the full chain of scans, and a signature where the
   * service captured one. `format: 'json'` returns the structured view,
   * including `gaps`: the reasons this particular document is weak (no
   * signature, no scan history, not yet delivered). Read those before filing
   * — the marketplace will.
   *
   * `postalCodeMatches` is deliberately tri-state. `null` means one side was
   * missing; `false` is the claim that the carrier delivered somewhere else.
   */
  proofOfDelivery(id: string, opts: { format?: 'json' | 'pdf' } = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/orders/${encodeURIComponent(id)}/proof-of-delivery`,
      query: opts.format ? { format: opts.format } : undefined,
    });
  }

  /** Orders with a purchased Crossly Shipping label that a courier can collect or a SCAN form can cover, by carrier. */
  pickupReady() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/orders/pickup-ready' });
  }
  /**
   * Book a carrier pickup. One carrier per pickup; `date` YYYY-MM-DD and a
   * window (`minTime`/`maxTime`, HH:MM) of at least an hour, up to 14 days
   * out. `address` defaults to the labels' ship-from. The response carries
   * the carrier's `confirmation` — quote it if the courier does not come.
   */
  schedulePickup(body: SchedulePickupInput, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/orders/pickups',
      body: body as unknown as JsonObject,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  pickups() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/orders/pickups' });
  }
  /**
   * SCAN forms — one barcode the counter scans once, giving every parcel its
   * acceptance scan. One form per carrier account and ship-from; omit
   * `orderIds` for every label not yet on a form. Forms build
   * asynchronously: poll `scanForm(id)` until `status` is `ready`.
   */
  createScanForms(body: { orderIds?: string[]; shipDate?: string } = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/orders/scan-forms',
      body: body as unknown as JsonObject,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  scanForms() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/orders/scan-forms' });
  }
  scanForm(id: string) {
    return this.http.request<JsonObject>({ method: 'GET', path: `/v1/orders/scan-forms/${encodeURIComponent(id)}` });
  }

  bulkPackingSlips(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/orders/bulk-packing-slips',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  counts() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/orders/counts' });
  }
  /**
   * Manually (re-)pull one or more connected platforms' order history for
   * a day-window — the Orders page's "Import orders" button. Independent
   * of the one-time post-connect backfill: safe to call repeatedly,
   * since sale detection dedupes on (platform, platformOrderId, userId)
   * — re-importing already-known orders is a no-op.
   *
   * `days`: null = All time (no limit); a positive integer = days back.
   * No zero/"None" — this call always means "go get me something".
   */
  importHistory(body: { platform?: string; platforms?: string[]; days: number | null }, opts: IdempotencyOpts = {}) {
    return this.http.request<{
      results: { platform: string; ok: boolean; reason?: string; accountsStarted?: number }[];
    }>({
      method: 'POST',
      path: '/v1/orders/import',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}

// ─── Sales ──────────────────────────────────────────────────────────────────

export class SalesResource {
  constructor(private http: HttpClient) {}
  /**
   * Sales, newest first by `detectedAt` (when Crossly recorded the sale), then by id. `platform` narrows to one
   * marketplace; `since` (ISO 8601) to sales recorded at or after that time. Each row carries `itemTitle`.
   */
  list(params: PaginationParams & { platform?: Platform; since?: string } = {}) {
    return this.http.request<JsonObject & { data: SaleRecord[] }>({
      method: 'GET',
      path: '/v1/sales',
      query: params,
    });
  }
  bulkDelete(ids: string[], opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/sales/bulk-delete',
      body: { ids },
      idempotencyKey: opts.idempotencyKey,
    });
  }
}

// ─── Inbox ──────────────────────────────────────────────────────────────────

// ReturnsResource lives in ./returns.ts (re-exported here for the barrels that read it from this file).
export { ReturnsResource } from './returns.js';
export type { ReturnBackToSelling } from './returns.js';

export { CustomersResource } from './customers.js';
