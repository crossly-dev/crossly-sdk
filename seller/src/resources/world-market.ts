import type { HttpClient } from './_shared.js';
import type {
  CreateSpatialPropertyLeaseEndResponse,
  CreateWorldMarketBuyResponse,
  CreateWorldMarketListingResponse,
  CreateWorldMarketPlotRentResponse,
  CreateWorldPropertyPlotPhotoUploadUrlResponse,
  CreateWorldPropertyPlotShowroomResponse,
  CreateWorldStreetOwnedUpkeepPayResponse,
  DeleteSpatialSceneGrantResponse,
  DeleteWorldMarketListingResponse,
  DeleteWorldPropertyPlotShowroomResponse,
  GetWorldBillingRailResponse,
  GetWorldMarketResponse,
  GetWorldPropertyPlotResponse,
  GetWorldPropertyRentalResponse,
  GetWorldStreetOwnedResponse,
  GetWorldStreetTrespassBarrierResponse,
  ListWorldMarketResponse,
  ListWorldMarketStreetSignsResponse,
  ListWorldPropertyPlotsResponse,
  ListWorldPropertyRentalsResponse,
  ListWorldPropertyTrespassedResponse,
  UpdateWorldPropertyPlotPhotoResponse,
  UpdateWorldPropertyRentingResponse,
  UpdateWorldStreetOwnedThemeResponse,
} from '../generated/api-types.js';

// ─── The Worlds Market and your property ─────────────────────────────────
//
// Plots and streets for sale or rent, buying and renting them (card or CBX),
// listing yours, your plots and the showroom on each, rentals both ways,
// trespass bans, and streets you own. Paying calls take an optional
// { rail, attemptId, showroomId, autopay }; a card payment that needs the
// buyer returns { requiresAction, paymentId, clientSecret }: confirm it with
// Stripe.js and call again with the same attemptId.

/** A Market or property record, as the api returns it. */
export type WorldMarketRecord = Record<string, unknown>;

export interface WorldMarketQuery {
  kind?: 'plot' | 'street';
  mode?: 'sale' | 'rent';
  street?: string;
  theme?: string;
  minPrice?: number;
  maxPrice?: number;
  size?: 'small' | 'medium' | 'large';
  traffic?: 'quiet' | 'steady' | 'busy';
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'traffic_desc';
  offset?: number;
  limit?: number;
}

export interface WorldPay {
  rail?: 'cash' | 'cbx';
  attemptId?: string;
  showroomId?: string;
  autopay?: boolean;
}

const e = encodeURIComponent;

/** A promoted Worlds place (a boosted showroom or convention). POST adToken to /api/public/shop/ads/click on open. */
export interface WorldPromotedPlace {
  kind: 'showroom' | 'convention';
  id: string;
  name: string;
  slug: string | null;
  startsAt: string | null;
  endsAt: string | null;
  sponsored: true;
  adToken: string;
}

export class WorldMarketResource {
  constructor(private readonly http: HttpClient) {}

  /** Promoted places: boosted showrooms and conventions, for a directory or map ("Promoted"). */
  promoted(query: { kind?: 'showroom' | 'convention'; limit?: number } = {}) {
    return this.http.request<{ data: WorldPromotedPlace[] }>({ method: 'GET', path: `/v1/world/promoted`, query: { ...query } });
  }

  /** Plots and streets on offer. */
  list(query: WorldMarketQuery = {}) {
    return this.http.request<ListWorldMarketResponse>({ method: 'GET', path: `/v1/world/market`, query: { ...query } });
  }

  /** One plot or street. */
  get(kind: 'plot' | 'street', id: string) {
    return this.http.request<GetWorldMarketResponse>({ method: 'GET', path: `/v1/world/market/${e(kind)}/${e(id)}` });
  }

  /** A street's for-sale and for-rent boards. */
  streetSigns(slug: string) {
    return this.http.request<ListWorldMarketStreetSignsResponse>({ method: 'GET', path: `/v1/world/market/streets/${e(slug)}/signs` });
  }

  /** Which rails can pay right now. */
  rails() {
    return this.http.request<GetWorldBillingRailResponse>({ method: 'GET', path: `/v1/world/billing/rails` });
  }

  /** Buy a plot or a street. */
  buy(kind: 'plot' | 'street', id: string, pay: WorldPay = {}) {
    return this.http.request<CreateWorldMarketBuyResponse>({ method: 'POST', path: `/v1/world/market/${e(kind)}/${e(id)}/buy`, body: pay });
  }

  /** Rent a plot offered for lease. */
  rent(plotId: string, pay: WorldPay = {}) {
    return this.http.request<CreateWorldMarketPlotRentResponse>({ method: 'POST', path: `/v1/world/market/plot/${e(plotId)}/rent`, body: pay });
  }

  /** List a plot for sale or rent, or a street for sale (price in CENTS; rent is weekly). */
  sell(body: { kind: 'plot' | 'street'; id: string; mode: 'sale' | 'rent'; priceCents: number }) {
    return this.http.request<CreateWorldMarketListingResponse>({ method: 'POST', path: `/v1/world/market/listings`, body });
  }

  /** Withdraw a listing. */
  withdraw(kind: 'plot' | 'street', id: string, mode: 'sale' | 'rent') {
    return this.http.request<DeleteWorldMarketListingResponse>({ method: 'DELETE', path: `/v1/world/market/listings/${e(kind)}/${e(id)}/${e(mode)}` });
  }

  /** Plot numbers on a street you are trespassed from. */
  trespassBarriers(slug: string) {
    return this.http.request<GetWorldStreetTrespassBarrierResponse>({ method: 'GET', path: `/v1/world/streets/${e(slug)}/trespass-barriers` });
  }

  /** Plots your store owns or rents. */
  myPlots() {
    return this.http.request<ListWorldPropertyPlotsResponse>({ method: 'GET', path: `/v1/world/property/plots` });
  }

  /** One plot of yours. */
  myPlot(plotId: string) {
    return this.http.request<GetWorldPropertyPlotResponse>({ method: 'GET', path: `/v1/world/property/plots/${e(plotId)}` });
  }

  /** Stand a showroom on a plot you own or rent. */
  assignShowroom(plotId: string, showroomId: string) {
    return this.http.request<CreateWorldPropertyPlotShowroomResponse>({ method: 'POST', path: `/v1/world/property/plots/${e(plotId)}/showroom`, body: { showroomId } });
  }

  /** Take the showroom off a plot. */
  unassignShowroom(plotId: string) {
    return this.http.request<DeleteWorldPropertyPlotShowroomResponse>({ method: 'DELETE', path: `/v1/world/property/plots/${e(plotId)}/showroom` });
  }

  /**
   * A presigned upload for a plot's photo (WebP/PNG/JPEG, up to 4 MB): PUT the image to `uploadUrl` with the same
   * Content-Type and exact Content-Length, then call `setPlotPhoto` with `publicUrl` and the returned `buildKey`.
   */
  plotPhotoUploadUrl(plotId: string, body: { contentType: 'image/webp' | 'image/png' | 'image/jpeg'; contentLength: number }) {
    return this.http.request<CreateWorldPropertyPlotPhotoUploadUrlResponse>({
      method: 'POST', path: `/v1/world/property/plots/${e(plotId)}/photo/upload-url`, body,
    });
  }

  /** Store a plot's photo: a render of its frontage (`buildKey` = its current one) or an in-world capture. */
  setPlotPhoto(plotId: string, body: { url: string; buildKey: string; source?: 'render' | 'capture' }) {
    return this.http.request<UpdateWorldPropertyPlotPhotoResponse>({ method: 'PUT', path: `/v1/world/property/plots/${e(plotId)}/photo`, body });
  }

  /** End a lease you own or rent (owner or tenant): the tenant's showroom leaves the plot. */
  endLease(leaseId: string) {
    return this.http.request<CreateSpatialPropertyLeaseEndResponse>({ method: 'POST', path: `/v1/spatial/property/leases/${e(leaseId)}/end`, body: {} });
  }

  /** Plots you rent out. */
  rentingOut() {
    return this.http.request<ListWorldPropertyRentalsResponse>({ method: 'GET', path: `/v1/world/property/rentals` });
  }

  /** One plot you rent out. */
  rentingOutLease(leaseId: string) {
    return this.http.request<GetWorldPropertyRentalResponse>({ method: 'GET', path: `/v1/world/property/rentals/${e(leaseId)}` });
  }

  /** Plots you rent. */
  renting() {
    return this.http.request<ListWorldPropertyRentalsResponse>({ method: 'GET', path: `/v1/world/property/renting` });
  }

  /** One plot you rent. */
  rentingLease(leaseId: string) {
    return this.http.request<GetWorldPropertyRentalResponse>({ method: 'GET', path: `/v1/world/property/renting/${e(leaseId)}` });
  }

  /** Weekly autopay on a card lease. */
  setAutopay(leaseId: string, autopay: boolean) {
    return this.http.request<UpdateWorldPropertyRentingResponse>({ method: 'PATCH', path: `/v1/world/property/renting/${e(leaseId)}`, body: { autopay } });
  }

  /** People your store banned. */
  trespassed() {
    return this.http.request<ListWorldPropertyTrespassedResponse>({ method: 'GET', path: `/v1/world/property/trespassed` });
  }

  /** Ban someone owner-wide or from one showroom. */
  trespass(body: { userId?: string; handle?: string; scope: 'owner' | 'place'; showroomId?: string; reason?: string }) {
    return this.http.request<ListWorldPropertyTrespassedResponse>({ method: 'POST', path: `/v1/world/property/trespassed`, body });
  }

  /** Lift a ban. */
  liftTrespass(userId: string, place: string) {
    return this.http.request<DeleteSpatialSceneGrantResponse>({ method: 'DELETE', path: `/v1/world/property/trespassed/${e(userId)}`, query: { place } });
  }

  /** A street you own, in one read. */
  ownedStreet(id: string) {
    return this.http.request<GetWorldStreetOwnedResponse>({ method: 'GET', path: `/v1/world/streets/owned/${e(id)}` });
  }

  /** Your street's theme (null clears it). */
  setStreetTheme(id: string, theme: string | null) {
    return this.http.request<UpdateWorldStreetOwnedThemeResponse>({ method: 'PUT', path: `/v1/world/streets/owned/${e(id)}/theme`, body: { theme } });
  }

  /** Pay your street's upkeep forward (1–12 weeks). */
  payStreetUpkeep(id: string, weeks: number, rail?: 'cash' | 'cbx') {
    return this.http.request<CreateWorldStreetOwnedUpkeepPayResponse>({ method: 'POST', path: `/v1/world/streets/owned/${e(id)}/upkeep/pay`, body: { weeks, rail } });
  }
}
