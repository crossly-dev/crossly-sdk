import type { HttpClient, IdempotencyOpts } from './_shared.js';
import type {
  CreateBrandingEventCancelResponse,
  CreateBrandingEventMessageResponse,
  GetBrandingBrandResponse,
  GetBrandingBrandTermResponse,
  GetBrandingEventResponse,
  ListBrandingBrandSellerSearchResponse,
  ListBrandingBrandSellersResponse,
  PathMessage,
  ShareImageResponse,
  ShareImageResponseData,
  UpdateBrandingBrandSellerResponse,
  UpdateBrandingEventSettingResponse,
} from '../generated/api-types.js';

// ─── Branding: drops (full config), events and the brand center ─────────────
//
// One drop is configured once and placed anywhere: the shop, the World, a live show, the storefront, featured.
// `config` mirrors @crosslister/shared branding/drop-config (DropConfigZ); the server reports rule problems with
// their path (e.g. `format.raffle.drawAt`).

export type BrandingDropPhase = 'hidden' | 'announced' | 'countdown' | 'live' | 'paused' | 'over';
export type BrandingDropControl = 'pause' | 'resume' | 'extend' | 'release-wave' | 'end' | 'draw';

export type BrandingConfigProblem = PathMessage;

export interface BrandingDrop {
  id: string;
  name: string;
  description: string | null;
  coverImageUrl: string | null;
  storefrontId: string | null;
  status: string;
  phase: BrandingDropPhase;
  format: string;
  placements: string[];
  announceAt: string | null;
  countdownAt: string | null;
  dropAt: string;
  endsAt: string | null;
  config: Record<string, unknown>;
  waves: Array<{ position: number; releaseAt: string; units: number; releasedAt: string | null; sold: number }>;
  counts: { entries: number; holding: number; sold: number; buyers: number };
  unitsAvailable: number | null;
  currentPriceCents: number | null;
  href: string;
  /** Drop everywhere: the other marketplaces the drop also publishes to (config.release.platforms). */
  releasePlatforms: string[];
  /** One drop read only: each marketplace's release state from the publish results. */
  releases?: BrandingDropRelease[];
}

export interface BrandingDropRelease {
  platform: string;
  state: 'scheduled' | 'publishing' | 'published' | 'failed' | 'delisted' | 'not_released';
  releaseAt: string;
  listings: number;
  published: number;
  publishing: number;
  failed: number;
  delisted: number;
  error: string | null;
  retryable: boolean;
}

export interface BrandingDropInput {
  name: string;
  description?: string | null;
  coverImageUrl?: string | null;
  config: Record<string, unknown>;
}

export interface BusinessVerification {
  verified: boolean;
  businessType: string | null;
  taxIdVerified: boolean;
  payoutsEnabled: boolean;
  reasons: string[];
  fixUrl: string;
  legalName: string | null;
}

/** POST /v1/branding/drops/:id/restock-run body (shared RestockRunInputZ). */
export interface RestockRunBody {
  platformListingId?: string | null;
  title?: string | null;
  description?: string | null;
  tiers: Array<{ minQty: number; priceCents: number }>;
  goalQty?: number | null;
  minQtyToProceed?: number;
  perBuyerMax?: number;
  days?: number;
  paymentMode?: 'authorize' | 'pay_refund';
  priorityHours?: number;
  shareCopy?: string | null;
}

/** GET /v1/share-images/:kind/:ref. */
export type ShareImage = ShareImageResponseData;

export interface RestockRun {
  dropId: string;
  groupBuyId: string;
  linkToken: string | null;
  sharePath: string;
  goal: number;
  closesAt: string;
  priorityUntil: string;
  entrantsNotified: number;
}

export class BrandingResource {
  constructor(private readonly http: HttpClient) {}

  listDrops(params: { scope?: 'upcoming' | 'live' | 'past' | 'drafts' | 'all'; limit?: number; cursor?: string } = {}) {
    return this.http.request<{ data: BrandingDrop[]; meta?: { nextCursor: string | null } }>({ method: 'GET', path: '/v1/branding/drops', query: params });
  }

  getDrop(id: string) {
    return this.http.request<{ data: BrandingDrop }>({ method: 'GET', path: `/v1/branding/drops/${encodeURIComponent(id)}` });
  }

  /** Who bought from a drop: public username, units, order id, when. */
  listDropBuyers(id: string) {
    return this.http.request<{ data: Array<{ buyer: string | null; units: number; purchaseId: string | null; claimedAt: string }> }>({ method: 'GET', path: `/v1/branding/drops/${encodeURIComponent(id)}/buyers` });
  }

  /** A vault-held drop's sales the Crossly vault ships: each order and its state (vault_ships | awaiting_payment | shipped), with tracking. */
  dropVaultFulfilment(id: string) {
    return this.http.request<{ data: Array<{ orderId: string; depositId: string; title: string | null; state: 'vault_ships' | 'awaiting_payment' | 'shipped'; trackingCode: string | null; soldAt: string | null; shippedAt: string | null }> }>({ method: 'GET', path: `/v1/branding/drops/${encodeURIComponent(id)}/vault-fulfilment` });
  }

  createDrop(body: BrandingDropInput, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: { drop: BrandingDrop; problems: BrandingConfigProblem[] } }>({ method: 'POST', path: '/v1/branding/drops', body, idempotencyKey: opts.idempotencyKey });
  }

  updateDrop(id: string, body: Partial<BrandingDropInput>, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: { drop: BrandingDrop; problems: BrandingConfigProblem[] } }>({ method: 'PATCH', path: `/v1/branding/drops/${encodeURIComponent(id)}`, body, idempotencyKey: opts.idempotencyKey });
  }

  deleteDrop(id: string) {
    return this.http.request<{ data: { deleted: boolean; drop: BrandingDrop | null } }>({ method: 'DELETE', path: `/v1/branding/drops/${encodeURIComponent(id)}` });
  }

  publishDrop(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: BrandingDrop }>({ method: 'POST', path: `/v1/branding/drops/${encodeURIComponent(id)}/publish`, idempotencyKey: opts.idempotencyKey });
  }

  controlDrop(id: string, control: BrandingDropControl, body: { endsAt?: string } = {}) {
    return this.http.request<{ data: BrandingDrop }>({ method: 'POST', path: `/v1/branding/drops/${encodeURIComponent(id)}/controls/${control}`, body });
  }

  /** Drop everywhere: resend one marketplace's failed publishes of a released drop. */
  retryDropRelease(id: string, platform: string, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: { sent: number; drop: BrandingDrop } }>({ method: 'POST', path: `/v1/branding/drops/${encodeURIComponent(id)}/releases/${encodeURIComponent(platform)}/retry`, idempotencyKey: opts.idempotencyKey });
  }

  /**
   * E5: a restock run on a sold-out or ended drop: a link-only group buy on one of its restocked listings. Its
   * waitlisted, raffle-losing and notify entrants are told and join first for priorityHours. One run per drop.
   */
  startRestockRun(id: string, body: RestockRunBody, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: RestockRun }>({ method: 'POST', path: `/v1/branding/drops/${encodeURIComponent(id)}/restock-run`, body, idempotencyKey: opts.idempotencyKey });
  }

  /**
   * E4: the share card (og:image) of one of your group buys, drops, events or live shows (the image changes only when
   * its state bucket does). `ref` is the id, or the slug for an event.
   */
  shareImage(kind: 'group-buys' | 'drops' | 'events' | 'live-shows', ref: string) {
    // One literal path per kind, as the v1 routes are (share-images.ts): the parity check reads each path from the text.
    const r = encodeURIComponent(ref);
    if (kind === 'group-buys') return this.http.request<ShareImageResponse>({ method: 'GET', path: `/v1/share-images/group-buys/${r}` });
    if (kind === 'drops') return this.http.request<ShareImageResponse>({ method: 'GET', path: `/v1/share-images/drops/${r}` });
    if (kind === 'live-shows') return this.http.request<ShareImageResponse>({ method: 'GET', path: `/v1/share-images/live-shows/${r}` });
    return this.http.request<ShareImageResponse>({ method: 'GET', path: `/v1/share-images/events/${r}` });
  }

  listEvents(params: { scope?: 'upcoming' | 'past' } = {}) {
    return this.http.request<GetBrandingEventResponse>({ method: 'GET', path: '/v1/branding/events', query: params });
  }

  saveEventSettings(id: string, body: { config: Record<string, unknown>; tiers?: unknown[] }) {
    return this.http.request<UpdateBrandingEventSettingResponse>({ method: 'PUT', path: `/v1/branding/events/${encodeURIComponent(id)}/settings`, body });
  }

  checkIn(id: string, qrToken: string) {
    return this.http.request<{ data: { ticketId: string; tier: string | null; checkedInAt: string } }>({ method: 'POST', path: `/v1/branding/events/${encodeURIComponent(id)}/check-in`, body: { qrToken } });
  }

  messageAttendees(id: string, body: { audience?: 'all' | 'going' | 'ticketed'; body: string }) {
    return this.http.request<CreateBrandingEventMessageResponse>({ method: 'POST', path: `/v1/branding/events/${encodeURIComponent(id)}/messages`, body });
  }

  cancelEvent(id: string, reason: string) {
    return this.http.request<CreateBrandingEventCancelResponse>({ method: 'POST', path: `/v1/branding/events/${encodeURIComponent(id)}/cancel`, body: { reason } });
  }

  getBrand() {
    return this.http.request<GetBrandingBrandResponse>({ method: 'GET', path: '/v1/branding/brand' });
  }

  updateBrand(body: { logoUrl?: string | null; bannerUrl?: string | null; story?: string | null; links?: Array<{ label: string; url: string }> }) {
    return this.http.request<GetBrandingBrandResponse>({ method: 'PATCH', path: '/v1/branding/brand', body });
  }

  /** Your authorised sellers, each with its store name. */
  listAuthorisedSellers() {
    return this.http.request<ListBrandingBrandSellersResponse>({ method: 'GET', path: '/v1/branding/brand/sellers' });
  }

  /** Find a store to authorise by its name or slug. */
  searchSellerStores(q: string) {
    return this.http.request<ListBrandingBrandSellerSearchResponse>({ method: 'GET', path: '/v1/branding/brand/sellers/search', query: { q } });
  }

  setAuthorisedSeller(body: { sellerUserId: string; status: 'active' | 'revoked'; note?: string | null }) {
    return this.http.request<UpdateBrandingBrandSellerResponse>({ method: 'PUT', path: '/v1/branding/brand/sellers', body });
  }

  /** Partner terms, this month's drop usage and the history. */
  brandTerms() {
    return this.http.request<GetBrandingBrandTermResponse>({ method: 'GET', path: '/v1/branding/brand/terms' });
  }

  businessVerification() {
    return this.http.request<{ data: BusinessVerification }>({ method: 'GET', path: '/v1/branding/business-verification' });
  }

  /** The store's Branding defaults (the Hub Overview's quick settings) new drops start from. */
  getSettings() {
    return this.http.request<{ data: BrandingDefaults }>({ method: 'GET', path: '/v1/branding/settings' });
  }

  updateSettings(body: Partial<BrandingDefaults>) {
    return this.http.request<{ data: BrandingDefaults }>({ method: 'PATCH', path: '/v1/branding/settings', body });
  }
}

export interface BrandingDefaults {
  timezone: string | null;
  notifyFollowers: boolean;
  botQueue: boolean;
  botCaptcha: boolean;
  cartHoldMinutes: number;
  leftovers: 'close' | 'relist' | 'waitlist_next';
}
