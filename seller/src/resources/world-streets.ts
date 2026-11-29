import type { HttpClient, IdempotencyOpts, StoreOpts } from './_shared.js';
import type {
  CreateSpatialStreetApplyResponse,
  CreateWorldDecorRetractResponse,
  CreateWorldPlaceItemWantResponse,
  DeleteDaoProposalResponse,
  GetSpatialSceneAttentionResponse,
  GetSpatialShopNeighbourhoodResponse,
  GetSpatialSpaceResponse,
  GetSpatialStreetAdmissionResponse,
  GetSpatialStreetDecorResponse,
  ListSpatialLeasesResponse,
  ListStallMineResponse,
  ListWorldDecorMarketResponse,
  ListWorldDecorStreetsResponse,
  SpatialStreetResponse,
  UpdateWorldStallBookingBoothResponse,
} from '../generated/api-types.js';

// ─── Streets, decor, leases and neighbourhoods in Crossly World ──────────
//
// Street admissions and invitations, street and stall decor, lease offers,
// moving your shop, what visitors looked at, the room catalogue, and "I would
// buy this". Listing on the decor market charges a COSM fee and stays on
// crossly.net; this resource only reads it.
//
// A street is a STORE's: the street calls take `opts.storefrontId` (sent as
// X-Storefront-Id); omitted, the client's store, else the account's default
// store (a call naming one street, the store that street belongs to).

/** A world read or write result, as the api returns it. */
export type WorldStreetRecord = Record<string, unknown>;

export class WorldStreetsResource {
  constructor(private readonly http: HttpClient) {}

  /** Withdraw a street request not founded yet. */
  withdrawStreetRequest(id: string, opts: StoreOpts = {}) {
    return this.http.request<DeleteDaoProposalResponse>({ method: 'DELETE', path: `/v1/spatial/streets/requests/${encodeURIComponent(id)}`, storefrontId: opts.storefrontId });
  }

  /** Who may open a shop on a street you own. */
  setStreetAdmission(id: string, admission: string, opts: StoreOpts = {}) {
    return this.http.request<SpatialStreetResponse>({ method: 'PATCH', path: `/v1/spatial/streets/owned/${encodeURIComponent(id)}`, body: { admission }, storefrontId: opts.storefrontId });
  }

  /** Street applications and invitations: the store's streets and the store's shop. */
  streetAdmissions(opts: StoreOpts = {}) {
    return this.http.request<GetSpatialStreetAdmissionResponse>({ method: 'GET', path: `/v1/spatial/streets/admissions`, storefrontId: opts.storefrontId });
  }

  /** Ask to open the store's shop on a street. */
  applyToStreet(slug: string, opts: StoreOpts = {}) {
    return this.http.request<CreateSpatialStreetApplyResponse>({ method: 'POST', path: `/v1/spatial/streets/${encodeURIComponent(slug)}/apply`, body: {}, storefrontId: opts.storefrontId });
  }

  /** Invite a shop to a street the store owns. */
  inviteToStreet(slug: string, shopSlug: string, opts: StoreOpts = {}) {
    return this.http.request<CreateSpatialStreetApplyResponse>({ method: 'POST', path: `/v1/spatial/streets/${encodeURIComponent(slug)}/invite`, body: { shopSlug }, storefrontId: opts.storefrontId });
  }

  /**
   * Accept a street admission. An APPLICATION is the store holding the street's to decide; an INVITATION is the
   * store holding the invited shop's. Seats the shop.
   */
  acceptStreetAdmission(id: string, opts: StoreOpts & IdempotencyOpts = {}) {
    return this.http.request<{ data: WorldStreetRecord }>({ method: 'POST', path: `/v1/spatial/streets/admissions/${encodeURIComponent(id)}/accept`, body: {}, idempotencyKey: opts.idempotencyKey, storefrontId: opts.storefrontId });
  }

  /** Decline a street admission (the same rule as accepting: street's store for applications, shop's store for invitations). */
  declineStreetAdmission(id: string, opts: StoreOpts & IdempotencyOpts = {}) {
    return this.http.request<{ data: WorldStreetRecord }>({ method: 'POST', path: `/v1/spatial/streets/admissions/${encodeURIComponent(id)}/decline`, body: {}, idempotencyKey: opts.idempotencyKey, storefrontId: opts.storefrontId });
  }

  /** Take back an admission the store sent: its shop's application, or its street's invitation. */
  withdrawStreetAdmission(id: string, opts: StoreOpts & IdempotencyOpts = {}) {
    return this.http.request<{ data: WorldStreetRecord }>({ method: 'POST', path: `/v1/spatial/streets/admissions/${encodeURIComponent(id)}/withdraw`, body: {}, idempotencyKey: opts.idempotencyKey, storefrontId: opts.storefrontId });
  }

  /** Plots on a street offered for lease. */
  streetLeases(slug: string) {
    return this.http.request<ListSpatialLeasesResponse>({ method: 'GET', path: `/v1/spatial/streets/${encodeURIComponent(slug)}/leases` });
  }

  /** The decor on a street you may dress. */
  streetDecor(slug: string, opts: StoreOpts = {}) {
    return this.http.request<GetSpatialStreetDecorResponse>({ method: 'GET', path: `/v1/spatial/streets/${encodeURIComponent(slug)}/decor`, storefrontId: opts.storefrontId });
  }

  /** Dress a street the store owns. */
  setStreetDecor(slug: string, decor: Record<string, unknown>, opts: StoreOpts = {}) {
    return this.http.request<GetSpatialStreetDecorResponse>({ method: 'PUT', path: `/v1/spatial/streets/${encodeURIComponent(slug)}/decor`, body: decor, storefrontId: opts.storefrontId });
  }

  /** Withdraw a lease offer nobody accepted. */
  withdrawLeaseOffer(id: string) {
    return this.http.request<DeleteDaoProposalResponse>({ method: 'POST', path: `/v1/spatial/property/leases/${encodeURIComponent(id)}/withdraw`, body: {} });
  }

  /** Streets you may dress. */
  decoratableStreets(opts: StoreOpts = {}) {
    return this.http.request<ListWorldDecorStreetsResponse>({ method: 'GET', path: `/v1/world/decor/streets`, storefrontId: opts.storefrontId });
  }

  /** Your stall bookings, to dress their booths. */
  stallsToDress() {
    return this.http.request<ListStallMineResponse>({ method: 'GET', path: `/v1/world/decor/stalls` });
  }

  /** Dress the booth of a stall you booked. */
  dressStallBooth(id: string, booth: Record<string, unknown>) {
    return this.http.request<UpdateWorldStallBookingBoothResponse>({ method: 'PUT', path: `/v1/world/stalls/bookings/${encodeURIComponent(id)}/booth`, body: booth });
  }

  /** Take placed decor back into your inventory. */
  retractDecor(input: { space: { kind: string; id: string }; key: string; value: string }) {
    return this.http.request<CreateWorldDecorRetractResponse>({ method: 'POST', path: `/v1/world/decor/retract`, body: input });
  }

  /** Decor copies others are reselling (read only). */
  decorMarket() {
    return this.http.request<ListWorldDecorMarketResponse>({ method: 'GET', path: `/v1/world/decor/market` });
  }

  /** Your shop's neighbourhood. */
  shopNeighbourhood() {
    return this.http.request<GetSpatialShopNeighbourhoodResponse>({ method: 'GET', path: `/v1/spatial/shop/neighbourhood` });
  }

  /** What visitors looked at in one of your rooms. */
  roomAttention(sceneId: string) {
    return this.http.request<GetSpatialSceneAttentionResponse>({ method: 'GET', path: `/v1/spatial/scenes/${encodeURIComponent(sceneId)}/attention` });
  }

  /** The room catalogue and warehouse units. */
  spaces() {
    return this.http.request<GetSpatialSpaceResponse>({ method: 'GET', path: `/v1/spatial/spaces` });
  }

  /** Tell a room owner you would buy an item. */
  wantItem(slug: string, itemId: string) {
    return this.http.request<CreateWorldPlaceItemWantResponse>({ method: 'POST', path: `/v1/world/places/${encodeURIComponent(slug)}/items/${encodeURIComponent(itemId)}/want`, body: {} });
  }
}
