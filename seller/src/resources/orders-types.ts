import type { JsonObject, Platform } from './_shared.js';

export interface SchedulePickupInput {
  orderIds: string[];
  date: string;
  minTime: string;
  maxTime: string;
  address?: { street1: string; city: string; state: string; zip: string; country?: string };
  instructions?: string;
}

/** A Crossly-marketplace return request (GET /v1/returns?source=request). */
export interface ReturnRequest {
  id: string;
  source: 'request';
  platform: 'crossly';
  orderId: string | null;
  purchaseId: string;
  reason: 'snad' | 'counterfeit' | 'damaged' | 'wrong_item' | 'other' | string;
  buyerNote: string | null;
  photoUrls: string[];
  state: string;
  awaitingParty: string | null;
  actionable: boolean;
  respondBy: string | null;
  returnLabelUrl: string | null;
  returnTracking: {
    carrier: string | null;
    code: string | null;
    status: string | null;
    deliveredAt: string | null;
  } | null;
  returnRecordId: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * What an OAuth app took from a sale whose listing it created — so
 * sale price − platform fee − appShare − label = payout. Dollars.
 * `estimated: true` until the ledger records it. `null` = no app share.
 */
export interface AppShare {
  appName: string;
  amount: number;
  estimated: boolean;
}

/**
 * One line of an order: the SAME shape the `order.created` / `sale.detected` webhooks send in `lineItems` (one
 * builder on the server for both). A Crossly order row is one line of the marketplace order, so there is one entry;
 * a multi-item marketplace order is one order per line sharing `platformOrderId`, each with its own `lineKey`.
 */
export interface OrderLineItem {
  lineKey: string | null;
  listingId: string;
  inventoryItemId: string | null;
  /** The MARKETPLACE's listing id (eBay item id, ...), not Crossly's. */
  platformListingId: string;
  /** The variant SKU the marketplace reported, else the listing's SKU. */
  sku: string | null;
  variantId: string | null;
  quantity: number;
  /** Dollars per unit, rounded to the cent. */
  unitPrice: number;
  /** Dollars for the line (the sale price). */
  total: number;
}

/**
 * `GET /v1/orders` / `GET /v1/orders/:id` rows: the order's own columns (loose JSON) plus its sale, typed, exactly as
 * `order.created` sent it. Money is a number in major units of the order's own `currency` (dollars for a US
 * marketplace, pounds for eBay UK): never add amounts across orders without converting. `detailsPending: true` (price and buyer not loaded yet), an
 * order with no sale, or a sale with no listing has null money and `lineItems: []`.
 */
export type OrderRecord = JsonObject & {
  /**
   * The readable order number of a Crossly sale (`NNN-NNNNNNN-NNNNNNN`, the number the buyer sees); null on other
   * platforms, whose `platformOrderId` is already readable. Display `orderNumber ?? platformOrderId`.
   */
  orderNumber?: string | null;
  appShare: AppShare | null;
  /**
   * ISO 4217, upper-case, never null: the currency every amount of this order is in (the sale's own; USD when the
   * marketplace gave none). Totals converted into your store currency: `analytics.summary()`.
   */
  currency: string;
  salePrice: number | null;
  platformFee: number | null;
  taxCollected: number | null;
  shippingCharged: number | null;
  /** 'exact' = the marketplace's charged fee; 'estimated' = Crossly's fee table. */
  feeSource: 'exact' | 'estimated' | string | null;
  detailsPending: boolean;
  /** The listing's SKU. */
  sku: string | null;
  quantity: number;
  lineItems: OrderLineItem[];
  /** The title of the listing that sold; null when no listing is linked to the order, or it has no title. */
  itemTitle?: string | null;
  /** The first photo of the listing that sold (a URL); null when no listing is linked, or it has no photo. */
  itemImageUrl?: string | null;
  /** When the order last entered the ship queue (status needs_fulfillment), ISO 8601; null before the field existed. */
  needsFulfillmentAt?: string | null;
  /** The business channel that sold it: retail, wholesale, auction, live, world or pos. */
  channel: 'retail' | 'wholesale' | 'auction' | 'live' | 'world' | 'pos' | string;
  /** The buyer's purchase-order number. */
  purchaseOrderRef: string | null;
  /** The on-account invoice behind a wholesale order; null when there is none. */
  trade: OrderTradeFacts | null;
  /**
   * The trade buyer's business: their company (`id` set) or, with no company, their verified business name (`id`
   * null). null on a consumer order.
   */
  buyerCompany?: OrderBuyerCompany | null;
};

/** Who bought a wholesale order, as a business. */
export interface OrderBuyerCompany {
  id: string | null;
  name: string;
}

/** A wholesale order's invoice and terms. */
export interface OrderTradeFacts {
  invoiceId: string;
  invoiceNumber: string;
  invoiceStatus: 'open' | 'partial' | 'overdue' | 'paid' | 'void';
  /** Net days; null = due on receipt. */
  netDays: number | null;
  dueAt: string | null;
  totalCents: number;
  amountPaidCents: number;
  balanceCents: number;
}

/** Every sale row carries `appShare`; the rest stays loose JSON. */
export type SaleRecord = JsonObject & { appShare: AppShare | null };

/** `GET /v1/orders` filters beside paging. */
export type OrderListFilters = {
  status?: string;
  platform?: Platform;
  updatedSince?: string;
  details?: 'pending';
  unlinked?: boolean;
  /** Find by the number the buyer quotes: a Crossly order number (NNN-NNNNNNN-NNNNNNN) or a marketplace order id. */
  orderNumber?: string;
  /** Only orders sold through this business channel (orders.channel). */
  channel?: 'retail' | 'wholesale' | 'auction' | 'live' | 'world' | 'pos';
  /** Work assignment: 'me', 'none', 'any' or a team member id (see `workAssignment`). */
  assignee?: string;
  /**
   * `needsFulfillmentAt`: by when the order last entered the ship queue, newest first (with
   * `status: 'needs_fulfillment'`, what newly needs shipping). Default `createdAt`.
   */
  sort?: 'createdAt' | 'needsFulfillmentAt';
  /** Only orders that entered the ship queue at or after this time (ISO 8601). */
  needsFulfillmentSince?: string;
};

/** Why a return came back, as a code (`reasonCode` on a return record). `reason` stays free text. */
export type ReturnReasonCode =
  | 'not_as_described'
  | 'wrong_size'
  | 'changed_mind'
  | 'damaged_in_transit'
  | 'counterfeit_claim'
  | 'other';

/** POST /v1/returns. */
export interface ReturnCreateInput {
  orderId: string;
  reason?: string;
  reasonCode?: ReturnReasonCode | null;
  /** Cents kept from the refund. Omitted = the store return policy's restocking fee; null = none. */
  restockingFeeCents?: number | null;
  /** Refund through the order's marketplace when the return label shows it delivered, or at the Inspect step. */
  refundOnReceipt?: boolean;
}

/** PATCH /v1/returns/{id}: every field optional, absent = unchanged. */
export interface ReturnUpdateInput {
  status?: 'requested' | 'in_transit' | 'received' | 'inspected' | 'restocked' | 'damaged' | 'resold' | 'cancelled';
  reason?: string;
  notes?: string;
  restockedToInventoryItemId?: string | null;
  reasonCode?: ReturnReasonCode | null;
  restockingFeeCents?: number | null;
  refundOnReceipt?: boolean;
}

/** GET /v1/returns/{id}/refund-quote. Cents. */
export interface ReturnRefundQuote {
  returnId: string;
  orderId: string;
  capCents: number | null;
  refundedCents: number;
  remainingCents: number | null;
  restockingFeeCents: number;
  /** What a refund sends back: remaining less the fee. null while the sale's price is unknown. */
  refundCents: number | null;
  /** The fee the store return policy would set. */
  policy: { percent: number; cents: number };
  refundIssuedAt: string | null;
  /**
   * The currency every cents figure here is in: the order's sale currency (ISO 4217, upper case; USD when the sale
   * names none). Always sent by the API; optional for older servers.
   */
  currency?: string;
}

/** POST /v1/returns/{id}/label and …/label/send. */
export interface ReturnLabel {
  returnId: string;
  labelUrl: string;
  /** The link the buyer prints. */
  shareUrl: string;
  trackingNumber: string | null;
  carrier: string | null;
  labelCostCents: number | null;
  alreadyPurchased: boolean;
  /** Sent to the buyer through the order messages; null = not asked. */
  sent: boolean | null;
  relayed?: boolean;
}
