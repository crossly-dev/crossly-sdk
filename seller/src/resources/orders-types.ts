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
 * `order.created` sent it. Money is DOLLARS as numbers. `detailsPending: true` (price and buyer not loaded yet), an
 * order with no sale, or a sale with no listing has null money and `lineItems: []`.
 */
export type OrderRecord = JsonObject & {
  /**
   * The readable order number of a Crossly sale (`NNN-NNNNNNN-NNNNNNN`, the number the buyer sees); null on other
   * platforms, whose `platformOrderId` is already readable. Display `orderNumber ?? platformOrderId`.
   */
  orderNumber?: string | null;
  appShare: AppShare | null;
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
};
