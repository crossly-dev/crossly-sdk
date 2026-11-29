import type { HttpClient, JsonObject } from './_shared.js';

/**
 * The Hub's Web3 area (api routes/v1/write/web3-hub.ts): every CBX you have,
 * staking, the per-wallet NFT auto-import toggle and import picker, and
 * launch management. Responses are `{ data }`.
 *
 * Amounts are base-unit STRINGS: a 9-decimal balance passes 2^53.
 */
export class Web3HubResource {
  constructor(private http: HttpClient) {}

  /**
   * Every CBX you have: `credit` (EARNED, withdrawable once matured, and
   * GRANTED, spend-only), `connected` (delegation headroom, a ceiling and
   * never a balance), each linked wallet's own on-chain CBX, and `totals`.
   */
  balances() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/web3/balances' });
  }

  /** Your stake: locked amount, tier, the tier ladder (fee discount, earn boost, cooldown) and past positions. */
  staking() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/web3/staking' });
  }

  /** Lock earned CBX into the best tier it reaches. A lock, never a yield. */
  stake(body: { baseUnits: string }) {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/web3/staking/stake', body });
  }

  /** Start unstaking: the earn boost stops now; the tokens release after the tier's cooldown. */
  unstake() {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/web3/staking/unstake', body: {} });
  }

  /** Turn a wallet's NFT auto-import on or off, or rename it. */
  updateWallet(id: string, body: { autoImport?: boolean; label?: string | null }) {
    return this.http.request<JsonObject>({ method: 'PATCH', path: `/v1/web3/wallets/${encodeURIComponent(id)}`, body });
  }

  /** What a linked wallet holds now, each NFT marked `inInventory`. Writes nothing. */
  walletHoldings(id: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/web3/wallets/${encodeURIComponent(id)}/holdings`,
    });
  }

  /** Add picked NFTs from a wallet to inventory (up to 200). */
  importFromWallet(id: string, body: { tokens: Array<{ chain: string; contract: string; tokenId: string }> }) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/web3/wallets/${encodeURIComponent(id)}/import`,
      body,
    });
  }

  /** A launch's phase timeline, progress, proceeds and recent mints. */
  launchStats(id: string) {
    return this.http.request<JsonObject>({ method: 'GET', path: `/v1/web3/launches/${encodeURIComponent(id)}/stats` });
  }

  /** Edit a launch draft before it deploys (any creation field except chain and owner). */
  updateLaunchDraft(id: string, body: JsonObject) {
    return this.http.request<JsonObject>({
      method: 'PATCH',
      path: `/v1/web3/launches/${encodeURIComponent(id)}`,
      body,
    });
  }

  /**
   * A store's SELLING wallets: the verified wallets one storefront lists NFTs
   * from and is paid into (personal wallets are `crosslyWallet` / `nftMarket`).
   * `storefrontId` names the store (else the client's, else the default store).
   */
  storeWallets(opts: { storefrontId?: string } = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/web3/store-wallets',
      storefrontId: opts.storefrontId,
    });
  }

  /** Each store wallet's native-coin balance (SOL / ETH / POL …, base units as strings; null = unread). */
  storeWalletBalances(opts: { storefrontId?: string } = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/web3/store-wallets/balances',
      storefrontId: opts.storefrontId,
    });
  }

  /** Link one of your verified wallets (`walletId` from `web3.wallets()`) to the store. Idempotent. Needs payouts:write. */
  linkStoreWallet(walletId: string, opts: { storefrontId?: string } = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/web3/store-wallets',
      body: { walletId },
      storefrontId: opts.storefrontId,
    });
  }

  /** Start adding a NEW selling wallet: returns `{ walletId, message }` for the wallet to sign (message '' = already verified). */
  storeWalletChallenge(
    body: { family: 'evm' | 'solana'; address: string; chainId?: number },
    opts: { storefrontId?: string } = {},
  ) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/web3/store-wallets/challenge',
      body,
      storefrontId: opts.storefrontId,
    });
  }

  /** Finish it: the signature over the challenge message (omit for an already verified wallet); verifies and links. */
  verifyStoreWallet(body: { walletId: string; signature?: string }, opts: { storefrontId?: string } = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/web3/store-wallets/verify',
      body,
      storefrontId: opts.storefrontId,
    });
  }

  /** Make a linked wallet the store's default selling wallet on its network (EVM or Solana). Needs payouts:write. */
  setDefaultStoreWallet(walletId: string, opts: { storefrontId?: string } = {}) {
    return this.http.request<JsonObject>({
      method: 'PUT',
      path: `/v1/web3/store-wallets/${encodeURIComponent(walletId)}/default`,
      storefrontId: opts.storefrontId,
    });
  }

  /** Stop the store selling from a wallet; the wallet and its other stores are unaffected. Needs payouts:write. */
  unlinkStoreWallet(walletId: string, opts: { storefrontId?: string } = {}) {
    return this.http.request<void>({
      method: 'DELETE',
      path: `/v1/web3/store-wallets/${encodeURIComponent(walletId)}`,
      storefrontId: opts.storefrontId,
    });
  }
}
