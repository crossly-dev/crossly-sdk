import type { HttpClient, IdempotencyOpts, JsonObject } from './_shared.js';
import type {
  CreateVaultMarketPartnerApplyResponse,
  DeleteVaultMarketOpeningWaitlistResponse,
  IdStatusResponse,
  ListVaultMarketHoldingsResponse,
  ListVaultMarketOpeningResponse,
  ListVaultMarketPartnerAccrualsResponse,
  ListVaultMarketSupplyDepositsResponse,
  ListVaultMarketSupplyInvitesResponse,
} from '../generated/api-types.js';

// ─── Vault supply: send inventory to the vault, round-ups, Market Open, partners ──
//
// `client.vaultMarkets.supply`. Inventory items matched to a catalogue variant
// go to the vault as one box with one prepaid label; each unit shows its key's
// Instant Exit line ("Instant Exit now: $X (N% of mark)" or "No market yet").
// Money is integer CENTS of US dollars; shares are basis points (bps).

export type VaultCondition = 'DS' | 'VNDS' | 'Used';
export interface SupplyParcel {
  lengthIn: number;
  widthIn: number;
  heightIn: number;
  weightOz: number;
}

export interface SendToVaultBody {
  items: Array<{ inventoryItemId: string; condition?: VaultCondition; gradeKey?: string | null }>;
  /** Once stored, list in the vault book at this share of the mark (5000-30000 bps). */
  autoListBps?: number | null;
  /** Turn lending on once stored (needs the lending registration and ID). */
  lendWhenIdle?: boolean;
  parcel?: SupplyParcel | null;
}

/** A holding a live show or a drop can sell from the vault (GET /v1/vault-markets/holdings/sell-sources). */
export interface VaultSellSource {
  vaultItemId: string;
  name: string | null;
  imageUrl: string | null;
  variantLabel: string | null;
  condition: string;
  gradeKey: string | null;
  status: string;
  situation: string;
  valueCents: number | null;
  valueSource: string;
  inventoryItemId: string | null;
  platformListingId: string | null;
  listingId: string | null;
  listingTitle: string | null;
  priceCents: number | null;
  blocked: 'not_sent_in' | 'not_on_shelf' | 'no_crossly_listing' | null;
  blockedReason: string | null;
}

export interface PartnerBatchBody {
  items: Array<{ variantId: string; condition: VaultCondition; gradeKey?: string | null; photos: string[] }>;
  parcel?: SupplyParcel | null;
}

/**
 * The store a call acts on (sent as `X-Storefront-Id`): send, deposits, boxes
 * and holdings belong to ONE of the seller's storefronts. Omitted: the client's
 * `storefrontId`, else the account's default store.
 */
export interface VaultStoreOpts {
  storefrontId?: string;
}

export class VaultMarketsSupplyResource {
  constructor(private http: HttpClient) {}

  /** Send inventory items to the vault as one box; returns the units made, the ones skipped (and why) and the label. */
  send(body: SendToVaultBody, opts: IdempotencyOpts & VaultStoreOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/vault-markets/supply/send',
      body,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  /** Your units sent to the vault, each with its Instant Exit line; optionally for some inventory items. */
  deposits(inventoryItemIds?: string[], opts: VaultStoreOpts = {}) {
    return this.http.request<ListVaultMarketSupplyDepositsResponse>({
      method: 'GET',
      path: '/v1/vault-markets/supply/deposits',
      query: inventoryItemIds?.length ? { inventoryItemIds: inventoryItemIds.join(',') } : undefined,
      storefrontId: opts.storefrontId,
    });
  }

  /** Change a deposit's toggles. */
  updateDeposit(
    id: string,
    body: { autoListBps?: number | null; lendWhenIdle?: boolean },
    opts: IdempotencyOpts & VaultStoreOpts = {},
  ) {
    return this.http.request<JsonObject>({
      method: 'PATCH',
      path: `/v1/vault-markets/supply/deposits/${encodeURIComponent(id)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  /** A box's label and tracking. */
  batch(id: string, opts: VaultStoreOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/vault-markets/supply/batches/${encodeURIComponent(id)}`,
      storefrontId: opts.storefrontId,
    });
  }

  /** Buy a box's label again after it failed. */
  retryLabel(id: string, parcel?: SupplyParcel | null, opts: IdempotencyOpts & VaultStoreOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/vault-markets/supply/batches/${encodeURIComponent(id)}/label`,
      body: { parcel: parcel ?? null },
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  /**
   * Everything you own in the vault (the seller Hub's Vault → Holdings): each unit's status and
   * situation, worth (`valueCents` + `valueSource`), declared and insured value, storage owed, its
   * open ask, deposit toggles, `inventoryItemId` (the inventory item it was sent in from, or got when it was
   * bought on the vault book) and `actions`. `meta` has the totals, recent boxes and ship-home prices.
   * Per store: a unit belongs to the store that sent it in; a unit with no deposit, to the default store.
   */
  holdings(opts: VaultStoreOpts = {}) {
    return this.http.request<ListVaultMarketHoldingsResponse>({
      method: 'GET',
      path: '/v1/vault-markets/holdings',
      storefrontId: opts.storefrontId,
    });
  }

  /**
   * Your holdings a live show or a drop can sell straight from the vault: each unit's worth, the Crossly listing of
   * its inventory item, and `blocked` (not_sent_in | not_on_shelf | no_crossly_listing) when it cannot go on the
   * block yet. Put one in a lineup with `liveShows.setLineup(..., { fromVault })` or `liveShows.addToNextShow`.
   */
  sellSources(opts: VaultStoreOpts = {}) {
    return this.http.request<{ data: VaultSellSource[] }>({
      method: 'GET',
      path: '/v1/vault-markets/holdings/sell-sources',
      storefrontId: opts.storefrontId,
    });
  }

  /** What shipping one owned unit home would charge now, line by line, for `standard` and `expedited`. Read-only. */
  withdrawQuote(id: string, opts: VaultStoreOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/vault-markets/holdings/${encodeURIComponent(id)}/withdraw-quote`,
      storefrontId: opts.storefrontId,
    });
  }

  /** Your seller round-up (null when none). */
  roundUp() {
    return this.http.request<{ roundUp: JsonObject | null }>({
      method: 'GET',
      path: '/v1/vault-markets/supply/round-up',
    });
  }

  /** Set the round-up: `shareBps` of each payout funds buys of one unit of `bookKey`. */
  setRoundUp(body: { bookKey: string; shareBps: number }, opts: IdempotencyOpts = {}) {
    return this.http.request<{ roundUp: JsonObject | null }>({
      method: 'PUT',
      path: '/v1/vault-markets/supply/round-up',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  stopRoundUp() {
    return this.http.request<{ roundUp: JsonObject | null }>({
      method: 'DELETE',
      path: '/v1/vault-markets/supply/round-up',
    });
  }

  /** Market Open invites to you as a dealer. */
  invites() {
    return this.http.request<ListVaultMarketSupplyInvitesResponse>({ method: 'GET', path: '/v1/vault-markets/supply/invites' });
  }

  answerInvite(id: string, accept: boolean, opts: IdempotencyOpts = {}) {
    return this.http.request<IdStatusResponse>({
      method: 'POST',
      path: `/v1/vault-markets/supply/invites/${encodeURIComponent(id)}`,
      body: { accept },
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Keys opening soon, with your place on each waitlist. */
  openingSoon() {
    return this.http.request<ListVaultMarketOpeningResponse>({ method: 'GET', path: '/v1/vault-markets/opening' });
  }

  opening(slug: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/vault-markets/opening/${encodeURIComponent(slug)}`,
    });
  }

  /** Join a waitlist (optionally with a friend's code). Inviting moves you up; nobody is paid. */
  joinWaitlist(slug: string, ref?: string | null, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/vault-markets/opening/${encodeURIComponent(slug)}/waitlist`,
      body: { ref: ref ?? null },
      idempotencyKey: opts.idempotencyKey,
    });
  }

  leaveWaitlist(slug: string) {
    return this.http.request<DeleteVaultMarketOpeningWaitlistResponse>({
      method: 'DELETE',
      path: `/v1/vault-markets/opening/${encodeURIComponent(slug)}/waitlist`,
    });
  }

  /** Your Vault Drop-off Partnership (null when you never applied) and whether your one-time ID check is done. */
  partnership() {
    return this.http.request<{ partnership: JsonObject | null; identity: { verified: boolean; status: string | null } }>({
      method: 'GET',
      path: '/v1/vault-markets/partners/me',
    });
  }

  applyPartner(
    body: {
      shopName: string;
      address?: Record<string, string | null> | null;
      website?: string | null;
      note?: string | null;
    },
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<CreateVaultMarketPartnerApplyResponse>({
      method: 'POST',
      path: '/v1/vault-markets/partners/apply',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** An approved partner sends walk-ins in under its code. */
  partnerBatch(body: PartnerBatchBody, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/vault-markets/partners/batches',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  partnerAccruals() {
    return this.http.request<ListVaultMarketPartnerAccrualsResponse>({ method: 'GET', path: '/v1/vault-markets/partners/accruals' });
  }
}
