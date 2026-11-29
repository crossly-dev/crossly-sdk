import type { HttpClient, JsonObject } from './_shared.js';

/**
 * Wallet contexts (spec CW, api routes/v1/write/wallet-contexts.ts): your default wallet per purpose, a store
 * wallet's NFT auto-import, a launch's collection perks and Discounts › Collection holders deals.
 * Responses are `{ data }`.
 */
export type WalletPurpose =
  | 'creator_royalties'
  | 'collection_deploy'
  | 'drop_receive'
  | 'game_rewards'
  | 'staking'
  | 'buyer_receive';

export type WalletDefaultRef =
  | { kind: 'collection'; chain: string; contract: string }
  | { kind: 'game'; experienceId: string };

export interface HolderDealBody {
  name: string;
  percentBps: number;
  holder: { chain: string; contract: string; collectionName?: string | null };
  limits?: { perBuyerUses?: number | null; totalUses?: number | null; budgetCents?: number | null };
  [k: string]: unknown;
}

export class WalletContextsResource {
  constructor(private http: HttpClient) {}

  /** Every personal purpose, its default, its per-collection / per-game overrides and what each resolves to today. */
  defaults() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/wallet/defaults' });
  }

  /** Set a purpose's default wallet, or an override for one collection or game. */
  setDefault(body: { purpose: WalletPurpose; walletId: string; ref?: WalletDefaultRef }) {
    return this.http.request<JsonObject>({ method: 'PUT', path: '/v1/wallet/defaults', body });
  }

  /** Clear a default, or one override (`refKind` + `refKey`). */
  clearDefault(query: { purpose: WalletPurpose; refKind?: 'collection' | 'game'; refKey?: string }) {
    const qs = new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined) as [string, string][]);
    return this.http.request<JsonObject>({ method: 'DELETE', path: `/v1/wallet/defaults?${qs.toString()}` });
  }

  /** Whether syncing a store wallet adds new NFTs to that store's inventory. Needs payouts:write. */
  setStoreWalletAutoImport(walletId: string, autoImport: boolean, opts: { storefrontId?: string } = {}) {
    return this.http.request<JsonObject>({
      method: 'PATCH',
      path: `/v1/web3/store-wallets/${encodeURIComponent(walletId)}`,
      body: { autoImport },
      storefrontId: opts.storefrontId,
    });
  }

  /**
   * Each NFT marketplace's status for the store (spec CN3): `live` only with a usable key AND a verified store
   * wallet of its network switched on for it; `reason` live | needs_key | no_store_wallet | wallet_not_enabled;
   * `keyMode` crossly (nothing to set up) | own_key. Envelope: `{ data: [...] }`.
   */
  storeMarketplaces(opts: { storefrontId?: string } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/web3/store-wallets/marketplaces', storefrontId: opts.storefrontId });
  }

  /** Switch one NFT marketplace on or off for a store wallet (opensea, rarible on EVM; magic_eden, tensor on Solana). Needs payouts:write. */
  setStoreWalletMarketplace(
    walletId: string,
    marketplace: 'opensea' | 'rarible' | 'magic_eden' | 'tensor',
    enabled: boolean,
    opts: { storefrontId?: string } = {},
  ) {
    return this.http.request<JsonObject>({
      method: 'PUT',
      path: `/v1/web3/store-wallets/${encodeURIComponent(walletId)}/marketplaces/${encodeURIComponent(marketplace)}`,
      body: { enabled },
      storefrontId: opts.storefrontId,
    });
  }

  /** Sync a store wallet: refresh its NFTs in the store's inventory (new ones only when the link auto-imports). */
  syncStoreWallet(walletId: string, opts: { storefrontId?: string } = {}) {
    return this.http.request<JsonObject>({ method: 'POST', path: `/v1/web3/store-wallets/${encodeURIComponent(walletId)}/sync`, body: {}, storefrontId: opts.storefrontId });
  }

  /** What a store wallet holds, each marked in-inventory or not. */
  storeWalletHoldings(walletId: string, opts: { storefrontId?: string } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: `/v1/web3/store-wallets/${encodeURIComponent(walletId)}/holdings`, storefrontId: opts.storefrontId });
  }

  /**
   * The store's Crossly NFTs: plots, streets its owner founded, vault receipt tokens in its wallets, and the store
   * wallets a plot purchase (property) and a receipt export (receiptsTo) use.
   */
  storeCrosslyNfts(opts: { storefrontId?: string } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/web3/store-wallets/nfts', storefrontId: opts.storefrontId });
  }

  /** Add picked NFTs (by chain + contract + tokenId) from a store wallet to inventory. */
  importFromStoreWallet(walletId: string, tokens: Array<{ chain: string; contract: string; tokenId: string }>, opts: { storefrontId?: string } = {}) {
    return this.http.request<JsonObject>({ method: 'POST', path: `/v1/web3/store-wallets/${encodeURIComponent(walletId)}/import`, body: { tokens }, storefrontId: opts.storefrontId });
  }

  /** A launch's collection perks (set at mint, follow the token). */
  launchPerks(launchId: string) {
    return this.http.request<JsonObject>({ method: 'GET', path: `/v1/web3/launches/${encodeURIComponent(launchId)}/perks` });
  }

  /** Replace a launch's collection perks; a type left out is removed. */
  setLaunchPerks(launchId: string, body: { perks: Array<{ config: JsonObject; active?: boolean }> }) {
    return this.http.request<JsonObject>({ method: 'PUT', path: `/v1/web3/launches/${encodeURIComponent(launchId)}/perks`, body });
  }

  clearLaunchPerks(launchId: string) {
    return this.http.request<JsonObject>({ method: 'DELETE', path: `/v1/web3/launches/${encodeURIComponent(launchId)}/perks` });
  }

  /** The store's Collection holders deals. */
  holderDeals(opts: { storefrontId?: string } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/discounts/holders', storefrontId: opts.storefrontId });
  }

  holderDeal(id: string) {
    return this.http.request<JsonObject>({ method: 'GET', path: `/v1/discounts/holders/${encodeURIComponent(id)}` });
  }

  createHolderDeal(body: HolderDealBody, opts: { storefrontId?: string } = {}) {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/discounts/holders', body, storefrontId: opts.storefrontId });
  }

  updateHolderDeal(id: string, body: HolderDealBody, opts: { storefrontId?: string } = {}) {
    return this.http.request<JsonObject>({ method: 'PUT', path: `/v1/discounts/holders/${encodeURIComponent(id)}`, body, storefrontId: opts.storefrontId });
  }

  deleteHolderDeal(id: string) {
    return this.http.request<JsonObject>({ method: 'DELETE', path: `/v1/discounts/holders/${encodeURIComponent(id)}` });
  }
}
