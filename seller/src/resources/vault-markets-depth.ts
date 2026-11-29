import type { HttpClient, IdempotencyOpts, JsonObject } from './_shared.js';
import type { SupplyParcel, VaultStoreOpts } from './vault-markets-supply.js';
import type {
  GetVaultMarketSettingResponse,
  ListVaultMarketPartnerFinderResponse,
  ListVaultMarketSupplyDeclaredValuesResponse,
  ListVaultMarketSupplyEligibilityResponse,
  ListVaultMarketSupplyShipmentsResponse,
  UpdateVaultMarketPartnerMeResponse,
} from '../generated/api-types.js';

// ─── The vault inside your business: defaults, Sell from first, Send in, Auto-buy ──
//
// `client.vaultMarkets.depth`. Your vault defaults; one inventory item's location split (own stock vs the vault,
// per location) and which unit a sale ships first; send eligibility; the Send-in stepper's send (a prepaid label
// or a drop-off at a partner, with declared values); shipments; the drop-off partner finder; and Auto-buy with
// payouts (a share of each payout as a vault buying budget, spent on your want list at or below your max prices).
// Money is integer CENTS of US dollars; shares are basis points (bps).

export type VaultSellFrom = 'vault_first' | 'warehouse_first' | 'cheapest';
export type VaultInsuranceRule = 'market' | 'cost' | 'price';
export type PartnerService = 'walk_in' | 'photography' | 'grading_prep' | 'authentication' | 'consignment';

export interface VaultSettingsPatch {
  sellFromDefault?: VaultSellFrom;
  suggestNewInventory?: boolean;
  insuranceRule?: VaultInsuranceRule;
  defaultGradingTier?: string | null;
}

export interface SendInBody {
  items: Array<{ inventoryItemId: string; declaredValueCents?: number | null }>;
  method: 'label' | 'dropoff';
  /** Required for `dropoff`: a partner from `partnerFinder`. */
  partnerId?: string | null;
  insured?: boolean;
  parcel?: SupplyParcel | null;
}

export interface AutoBuyBody {
  /** Share of each payout set aside (100-5000 bps). */
  shareBps: number;
  /** The want list, in order; `bookKey` as the vault book names it. */
  wants: Array<{ bookKey: string; maxPriceCents?: number | null }>;
}

const ids = (list?: string[]) => (list?.length ? list.join(',') : undefined);

export class VaultMarketsDepthResource {
  constructor(private http: HttpClient) {}

  /** Your vault defaults. */
  settings() {
    return this.http.request<GetVaultMarketSettingResponse>({ method: 'GET', path: '/v1/vault-markets/settings' });
  }

  /** Change your vault defaults (only the fields you send). */
  updateSettings(body: VaultSettingsPatch, opts: IdempotencyOpts = {}) {
    return this.http.request<GetVaultMarketSettingResponse>({
      method: 'PUT',
      path: '/v1/vault-markets/settings',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Where one inventory item's units are, its Sell from first choice and whether it can be sent now. */
  itemLocation(inventoryItemId: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/vault-markets/items/${encodeURIComponent(inventoryItemId)}/location`,
    });
  }

  /** Which unit a sale of this item ships first; null = your default. */
  setSellFrom(inventoryItemId: string, sellFrom: VaultSellFrom | null, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PUT',
      path: `/v1/vault-markets/items/${encodeURIComponent(inventoryItemId)}/sell-from`,
      body: { sellFrom },
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Can these items (or every item linked to a listing) go to the vault now? Each says why not. */
  eligibility(q: { inventoryItemIds?: string[]; listingId?: string }) {
    return this.http.request<ListVaultMarketSupplyEligibilityResponse>({
      method: 'GET',
      path: '/v1/vault-markets/supply/eligibility',
      query: { inventoryItemIds: ids(q.inventoryItemIds), listingId: q.listingId },
    });
  }

  /** The inventory item of a vault unit: the one it was sent in from, or the one it got when bought on the book. */
  holdingInventoryItem(vaultItemId: string) {
    return this.http.request<{ inventoryItemId: string | null }>({
      method: 'GET',
      path: `/v1/vault-markets/holdings/${encodeURIComponent(vaultItemId)}/inventory-item`,
    });
  }

  /** Send items in: one box on a prepaid label, or a drop-off at a partner (returns the counter code). */
  sendIn(body: SendInBody, opts: IdempotencyOpts & VaultStoreOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/vault-markets/supply/send-in',
      body,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  /** What each item's declared value starts at, by your insurance rule. */
  declaredValues(inventoryItemIds: string[]) {
    return this.http.request<ListVaultMarketSupplyDeclaredValuesResponse>({
      method: 'GET',
      path: '/v1/vault-markets/supply/declared-values',
      query: { inventoryItemIds: ids(inventoryItemIds) },
    });
  }

  /** Your shipments into the vault, newest first. */
  shipments(opts: VaultStoreOpts = {}) {
    return this.http.request<ListVaultMarketSupplyShipmentsResponse>({
      method: 'GET',
      path: '/v1/vault-markets/supply/shipments',
      storefrontId: opts.storefrontId,
    });
  }

  /** One shipment, with each unit and whether it was received. */
  shipment(id: string, opts: VaultStoreOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/vault-markets/supply/shipments/${encodeURIComponent(id)}`,
      storefrontId: opts.storefrontId,
    });
  }

  /** Drop-off partners near a postal code. */
  partnerFinder(q: { postalCode?: string; service?: PartnerService } = {}) {
    return this.http.request<ListVaultMarketPartnerFinderResponse>({
      method: 'GET',
      path: '/v1/vault-markets/partners/finder',
      query: { postalCode: q.postalCode, service: q.service },
    });
  }

  /** Your partnership's finder profile (approved partners). */
  updatePartnerProfile(
    body: { postalCode?: string | null; hours?: Record<string, string> | null; services?: PartnerService[]; listed?: boolean },
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<UpdateVaultMarketPartnerMeResponse>({
      method: 'PATCH',
      path: '/v1/vault-markets/partners/me',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Auto-buy with payouts: budget, want list, history, paused or not. */
  autoBuy() {
    return this.http.request<{ explainer: string; autoBuy: JsonObject | null }>({ method: 'GET', path: '/v1/vault-markets/auto-buy' });
  }

  /** Set up or change Auto-buy with payouts (the whole want list, in order). */
  setAutoBuy(body: AutoBuyBody, opts: IdempotencyOpts = {}) {
    return this.http.request<{ explainer: string; autoBuy: JsonObject | null }>({
      method: 'PUT',
      path: '/v1/vault-markets/auto-buy',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  pauseAutoBuy(opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/vault-markets/auto-buy/pause', idempotencyKey: opts.idempotencyKey });
  }

  resumeAutoBuy(opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/vault-markets/auto-buy/resume', idempotencyKey: opts.idempotencyKey });
  }

  stopAutoBuy(opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({ method: 'DELETE', path: '/v1/vault-markets/auto-buy', idempotencyKey: opts.idempotencyKey });
  }
}
