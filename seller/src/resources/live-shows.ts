import type { HttpClient } from './_shared.js';

/**
 * Live shows (W8a): a show's lineup, the replay moment a purchase sold at,
 * and one box per buyer per show.
 */
export interface LineupItem { platformListingId: string; position: number; slug: string | null; title: string | null; priceCents: number; imageUrl: string | null; available: boolean; pinned: boolean; /** Ships from the Crossly vault when it sells. */ fromVault: boolean }
/** A lineup item that ships from the vault: its listing, and the unit you picked (optional). */
export interface VaultLineupPick { platformListingId: string; vaultItemId?: string | null }
export interface VaultFulfilmentLine {
  orderId: string; depositId: string; title: string | null;
  /** vault_ships: the vault is shipping it; awaiting_payment: its ship fee is due; shipped. */
  state: 'vault_ships' | 'awaiting_payment' | 'shipped';
  trackingCode: string | null; soldAt: string | null; shippedAt: string | null;
}
export interface NextShowAdd { streamId: string; streamTitle: string; scheduledAt: string; platformListingId: string; items: LineupItem[] }
export interface LiveMoment { streamId: string; title: string; sellerUserId: string; status: string; replayUrl: string | null; offsetSeconds: number; soldAt: string }
export interface ShowShipment {
  id: string; streamId: string; streamTitle: string;
  /** open | shipped */
  status: string;
  buyerName: string | null; trackingNumber: string | null; carrier: string | null; labelUrl: string | null;
  /** Postage refunded to the buyer when the box shipped, cents. */
  refundedPostageCents: number;
  orders: Array<{ orderId: string; purchaseId: string; title: string | null; shippingCents: number; orderStatus: string | null }>;
}
/** A show listings can still be added to (scheduled or live). */
export interface UpcomingShow { source: 'crossly' | 'whatnot'; id: string; title: string; status: string; scheduledAt: string; lineupCount: number }
export interface AttachListingsToShowInput {
  listingIds: string[];
  /** crossly (default): your show's lineup. whatnot: recorded on each listing's Whatnot tab. */
  source?: 'crossly' | 'whatnot';
  /** Crossly: the show id (required). Whatnot: the show's id or link on Whatnot (optional). */
  showId?: string;
  /** Crossly shows take `lineup` only. */
  mode?: 'lineup' | 'reserved_for_live' | 'flash_sale';
  /** Required with mode flash_sale. */
  flash?: { percent: number; perBuyerCap?: number };
}
export interface AttachListingsToShowResult {
  source: 'crossly' | 'whatnot';
  showId: string | null;
  mode: 'lineup' | 'reserved_for_live' | 'flash_sale';
  attached: number;
  /** code: not_on_crossly | lineup_full (not attached), already_in_lineup (ok, it was there). */
  items: Array<{ listingId: string; ok: boolean; platformListingId: string | null; code?: string }>;
}
export interface SentGift { id: string; recipientName: string; recipientEmail: string; status: string; teaserSentAt: string | null; revealedAt: string | null; openedAt: string | null; thanksMessage: string | null; createdAt: string; url: string }

/** Seller side. Lineup needs `listings:write`; boxes `orders:read` / `orders:write`. */
export class LiveShowsResource {
  constructor(private http: HttpClient) {}

  /** Your shows that can still take listings, soonest first. `includeWhatnot` adds whether Whatnot shows can be listed. */
  upcoming(params: { includeWhatnot?: boolean } = {}) {
    return this.http.request<{ data: UpcomingShow[]; whatnot?: { available: boolean; reason: string | null } }>({
      method: 'GET', path: '/v1/live/shows/upcoming', query: params.includeWhatnot ? { include: 'whatnot' } : {},
    });
  }

  /** Add listings to a show: a Crossly show's lineup (appended), or a Whatnot show on each listing's Whatnot tab. Needs `listings:write`. */
  attachListings(input: AttachListingsToShowInput, opts: { idempotencyKey?: string } = {}) {
    return this.http.request<{ data: AttachListingsToShowResult }>({ method: 'POST', path: '/v1/listings/bulk-attach-show', body: input, ...(opts.idempotencyKey ? { idempotencyKey: opts.idempotencyKey } : {}) });
  }

  /** `fromVault`: the items that ship from your vault (omitted = each item keeps its source). */
  setLineup(streamId: string, platformListingIds: string[], opts: { fromVault?: VaultLineupPick[] } = {}) {
    return this.http.request<{ data: LineupItem[] }>({ method: 'PUT', path: `/v1/live-streams/${encodeURIComponent(streamId)}/lineup`, body: { platformListingIds, ...(opts.fromVault ? { fromVault: opts.fromVault } : {}) } });
  }

  /** Put a vaulted unit (one you sent in) at the end of your next scheduled show, shipping from the vault. */
  addToNextShow(vaultItemId: string) {
    return this.http.request<{ data: NextShowAdd }>({ method: 'POST', path: '/v1/live-streams/next/lineup', body: { vaultItemId } });
  }

  /** A show's sales the vault ships, and where each stands. */
  vaultFulfilment(streamId: string) {
    return this.http.request<{ data: VaultFulfilmentLine[] }>({ method: 'GET', path: `/v1/live-streams/${encodeURIComponent(streamId)}/vault-fulfilment` });
  }

  shipments(params: { streamId?: string; status?: 'open' | 'shipped' } = {}) {
    return this.http.request<{ data: ShowShipment[] }>({ method: 'GET', path: '/v1/live-shipments', query: params });
  }

  /** One label for the whole box; extra postage is refunded to the buyer. */
  buyLabel(shipmentId: string) {
    return this.http.request<{ data: ShowShipment }>({ method: 'POST', path: `/v1/live-shipments/${encodeURIComponent(shipmentId)}/label` });
  }

  ship(shipmentId: string, input: { trackingNumber: string; carrier?: string }) {
    return this.http.request<{ data: ShowShipment }>({ method: 'POST', path: `/v1/live-shipments/${encodeURIComponent(shipmentId)}/ship`, body: input });
  }
}

/** Buyer side (`buyer.liveShows`). */
export class BuyerLiveShowsResource {
  constructor(private http: HttpClient) {}

  lineup(streamId: string) {
    return this.http.request<{ data: LineupItem[] }>({ method: 'GET', path: `/v1/buyer/live-streams/${encodeURIComponent(streamId)}/lineup` });
  }

  /** Where in the replay a purchase sold; null when it was not bought in a show. */
  moment(purchaseId: string) {
    return this.http.request<{ data: LiveMoment | null }>({ method: 'GET', path: `/v1/buyer/purchases/${encodeURIComponent(purchaseId)}/live-moment` });
  }

  shipments() {
    return this.http.request<{ data: ShowShipment[] }>({ method: 'GET', path: '/v1/buyer/live-shipments' });
  }

  /** Items you sent as gifts (send one with `gift` on checkout). */
  giftsSent() {
    return this.http.request<{ data: SentGift[] }>({ method: 'GET', path: '/v1/buyer/gifts/sent' });
  }
}
