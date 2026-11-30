import type { HttpClient } from './_shared.js';
import type { ApiOperations, CreateRentalExtensionDecideResponse, GetRentalInventoryResponse, GetRentalInventoryResponseData } from '../generated/api-types.js';

/** `{ data: { ok } }`, keyed on the operation so a regenerated shape name cannot break it. */
type RemoveOfferResponse = ApiOperations['deleteRentalOffer']['response'];

export interface RentalOfferInput { dailyCents: number; weeklyCents?: number | null; depositCents: number; minDays: number; maxDays: number; bufferDays: number; rentOnly?: boolean; requireApproval?: boolean; active?: boolean;
  /** Inclusive YYYY-MM-DD ranges you are not renting it; bookings may not touch them. Omit to leave unchanged. */
  blackoutRanges?: RentalDateRange[];
  /** Shown to renters before they book: packing, cleaning, what counts as damage. Omit to leave unchanged; null clears. */
  returnPolicy?: string | null }
export interface RentalDateRange { start: string; end: string }
/** A policy a rental inherits from Settings › Policies (resolved: preset, the level it came from, and its editor). */
export interface RentalPolicyRef { presetId: string | null; presetName: string | null; level: 'override' | 'listing' | 'store' | 'seller_default' | 'legacy' | 'default'; summary: string | null; editPath: string }
/** The return and payment policies a rental offer inherits; `returnPolicyText` is what the renter reads. */
export interface RentalPolicy { return: RentalPolicyRef & { protections: string[]; arrivalPhotos: { required: boolean; windowHours: number }; claimWindowDays: number | null }; payment: RentalPolicyRef & { acceptedMethods: string[]; depositRequiredBps: number | null }; returnPolicyOverride: string | null; returnPolicyText: string | null }
export interface SellerRentalOffer extends Required<Pick<RentalOfferInput, 'rentOnly' | 'requireApproval' | 'active'>>, Omit<RentalOfferInput, 'rentOnly' | 'requireApproval' | 'active' | 'blackoutRanges' | 'returnPolicy'> { platformListingId: string; sellerUserId: string; listingId: string | null; slug: string | null; title: string; imageUrl: string | null; blackoutRanges: RentalDateRange[]; returnPolicy: string | null; policy: RentalPolicy | null; createdAt: string; updatedAt: string }
export interface SellerRental { id: string; status: string; title: string; startDate: string; endDate: string; days: number; rentCents: number; shippingCents: number; depositCents: number; labelUrl: string | null; outboundTracking: string | null; returnTracking: string | null; claimCents: number; claimNote: string | null; claimPhotos: string[] | null; claimDisputed: boolean; conditionPhotosOut: string[] | null; conditionPhotosIn: string[] | null; approvalDueAt: string | null; depositRefundedCents?: number | null; slug: string | null; imageUrl: string | null; shippedAt?: string | null; returnedAt?: string | null; shipTo?: Record<string, unknown>; platformListingId?: string }
export interface RentalClaimInput { cents: number; note: string; photos?: string[] }
/** The store's rental defaults (a partial option set every item inherits) and its payout timing. */
export interface RentalSettings { defaults: Record<string, unknown>; payoutTiming: 'on_start' | 'on_return'; onStartAllowed: boolean; onStartNote: string | null; updatedAt: string | null }
export interface RentalCalendar { from: string; to: string; items: Array<{ platformListingId: string; listingId: string | null; slug: string | null; title: string; imageUrl: string | null; active: boolean; quantity: number; blackouts: RentalDateRange[]; bookings: Array<{ id: string; status: string; unit: number; startDate: string; endDate: string; bufferFrom: string; bufferTo: string; renterName: string | null }> }> }
export interface RentalHistoryQuery { view?: 'active' | 'history' | 'all'; status?: string[]; q?: string; from?: string; to?: string; platformListingId?: string; limit?: number; offset?: number }
export interface RentalTimelineStep { key: string; label: string; at: string | null; done: boolean; current: boolean }
export interface RentalDetail extends SellerRental { statusLabel: string; timeline: RentalTimelineStep[]; events: Array<{ id: string; kind: string; actor: string; data: Record<string, unknown>; at: string }>; extensions: Array<{ id: string; days: number; cents: number; status: string; createdAt: string; decidedAt: string | null }>; actions: string[]; payments: Record<string, number | string | null>; buyout: { enabled: boolean; priceCents: number; creditCents: number; dueCents: number } }
/** An inventory item's rentals (GET /v1/rentals/inventory/:inventoryItemId). `out` units are reserved on the item. */
export type InventoryItemRentals = GetRentalInventoryResponseData;
export interface BulkRentableResult { listingId: string; ok: boolean; platformListingId: string | null; problem: string | null }

/** Rent your Crossly listings out. Offers need `listings:*`; bookings `orders:*`. */
export class RentalsResource {
  constructor(private readonly http: HttpClient) {}
  list() { return this.http.request<{ data: SellerRental[] }>({ method: 'GET', path: '/v1/rentals' }); }
  offers() { return this.http.request<{ data: SellerRentalOffer[] }>({ method: 'GET', path: '/v1/rentals/offers' }); }
  /** The return and payment policies a rental inherits (the store's, or one listing's with `listingId`). */
  policy(listingId?: string) { return this.http.request<{ data: RentalPolicy | null }>({ method: 'GET', path: '/v1/rentals/policy', query: listingId ? { listingId } : undefined }); }
  setOffer(platformListingId: string, input: RentalOfferInput) { return this.http.request<{ data: SellerRentalOffer }>({ method: 'PUT', path: `/v1/rentals/offers/${encodeURIComponent(platformListingId)}`, body: input }); }
  removeOffer(platformListingId: string) { return this.http.request<RemoveOfferResponse>({ method: 'DELETE', path: `/v1/rentals/offers/${encodeURIComponent(platformListingId)}` }); }
  /** Buy the outbound and return labels. */
  labels(id: string) { return this.http.request<{ data: SellerRental }>({ method: 'POST', path: `/v1/rentals/${encodeURIComponent(id)}/labels` }); }
  /** At least 2 photos of its condition as it leaves (URLs you uploaded). */
  shipped(id: string, photos: string[]) { return this.http.request<{ data: SellerRental }>({ method: 'POST', path: `/v1/rentals/${encodeURIComponent(id)}/shipped`, body: { photos } }); }
  approve(id: string) { return this.http.request<{ data: SellerRental }>({ method: 'POST', path: `/v1/rentals/${encodeURIComponent(id)}/approve` }); }
  decline(id: string) { return this.http.request<{ data: SellerRental }>({ method: 'POST', path: `/v1/rentals/${encodeURIComponent(id)}/decline` }); }
  returned(id: string) { return this.http.request<{ data: SellerRental }>({ method: 'POST', path: `/v1/rentals/${encodeURIComponent(id)}/returned` }); }
  cancel(id: string) { return this.http.request<{ data: SellerRental }>({ method: 'POST', path: `/v1/rentals/${encodeURIComponent(id)}/cancel` }); }
  claim(id: string, input: RentalClaimInput) { return this.http.request<{ data: SellerRental }>({ method: 'POST', path: `/v1/rentals/${encodeURIComponent(id)}/claim`, body: input }); }
  settings() { return this.http.request<{ data: RentalSettings }>({ method: 'GET', path: '/v1/rentals/settings' }); }
  setSettings(input: { defaults?: Record<string, unknown>; payoutTiming?: 'on_start' | 'on_return' }) { return this.http.request<{ data: RentalSettings }>({ method: 'PUT', path: '/v1/rentals/settings', body: input }); }
  calendar(input: { from: string; to: string; platformListingId?: string }) { return this.http.request<{ data: RentalCalendar }>({ method: 'GET', path: '/v1/rentals/calendar', query: input }); }
  history(query: RentalHistoryQuery = {}) { return this.http.request<{ data: SellerRental[]; pagination?: { page: number; limit: number; total?: number } }>({ method: 'GET', path: '/v1/rentals/history', query: { ...query, status: query.status?.join(',') } }); }
  get(id: string) { return this.http.request<{ data: RentalDetail }>({ method: 'GET', path: `/v1/rentals/${encodeURIComponent(id)}` }); }
  delivered(id: string) { return this.http.request<{ data: SellerRental }>({ method: 'POST', path: `/v1/rentals/${encodeURIComponent(id)}/delivered` }); }
  inspect(id: string, input: { checklist?: Array<{ item: string; ok: boolean }>; photos?: string[]; release?: boolean }) { return this.http.request<{ data: SellerRental }>({ method: 'POST', path: `/v1/rentals/${encodeURIComponent(id)}/inspect`, body: input }); }
  /** An inventory item's rentals: units out now (reserved on the item), upcoming bookings and returns waiting for inspection. */
  forInventoryItem(inventoryItemId: string) { return this.http.request<GetRentalInventoryResponse>({ method: 'GET', path: `/v1/rentals/inventory/${encodeURIComponent(inventoryItemId)}` }); }
  releaseDeposit(id: string) { return this.http.request<{ data: SellerRental }>({ method: 'POST', path: `/v1/rentals/${encodeURIComponent(id)}/release-deposit` }); }
  reportNotReturned(id: string) { return this.http.request<{ data: SellerRental }>({ method: 'POST', path: `/v1/rentals/${encodeURIComponent(id)}/not-returned` }); }
  decideExtension(id: string, extensionId: string, approve: boolean) { return this.http.request<CreateRentalExtensionDecideResponse>({ method: 'POST', path: `/v1/rentals/${encodeURIComponent(id)}/extensions/${encodeURIComponent(extensionId)}/decide`, body: { approve } }); }
  /** Make up to 200 Crossly listings rentable with the same options; `percentOfPriceBps` prices each day as a share of its price. */
  bulkRentable(input: { listingIds: string[]; options?: Record<string, unknown>; percentOfPriceBps?: number | null }) { return this.http.request<{ data: BulkRentableResult[] }>({ method: 'POST', path: '/v1/rentals/bulk-rentable', body: input }); }
}
