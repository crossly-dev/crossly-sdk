import type { HttpClient } from './_shared.js';
import type { TcgGameId } from './tcg.js';
import type { CreateTcgNftReconcileResponse } from '../generated/api-types.js';

// ─── The Crossly wallet and TCG card NFTs ──────────────────────────────────
//
// Every account gets a self-custody Solana wallet (an embedded wallet the
// user can export; Crossly cannot sign for it). Every first-party TCG card a
// player receives is minted into it as a compressed NFT; starter copies are
// soulbound. Card counts follow the chain: reconcile after moving cards.

export interface CrosslyWalletView {
  status: 'none' | 'pending' | 'active' | 'failed';
  address: string | null;
  provider: string | null;
  /** False until the operator configures the wallet provider; `missing` names what is unset. */
  configured: boolean;
  missing: string[];
  client: { provider: string; appId: string } | null;
  mintingConfigured: boolean;
  /** Your card NFTs by status (pending, minting, minted, failed, transferred_out). */
  cards: Record<string, number>;
}

export interface TcgCardNft {
  id: string;
  game: string;
  cardId: string;
  soulbound: boolean;
  status: 'pending' | 'minting' | 'minted' | 'failed' | 'transferred_out';
  assetId: string | null;
  owner: string | null;
  mintedAt: string | null;
}

export class CrosslyWalletResource {
  constructor(private readonly http: HttpClient) {}

  /** Your Crossly wallet. */
  get() {
    return this.http.request<{ data: CrosslyWalletView }>({ method: 'GET', path: '/v1/wallet/crossly' });
  }
  /** Create it now (otherwise created for you in the background). Idempotent. */
  provision() {
    return this.http.request<{ data: CrosslyWalletView }>({ method: 'POST', path: '/v1/wallet/crossly' });
  }
  /** Your card NFTs for a game. */
  cardNfts(game: TcgGameId = 'grail-hunters') {
    return this.http.request<{ data: TcgCardNft[] }>({ method: 'GET', path: `/v1/tcg/${encodeURIComponent(game)}/nfts` });
  }
  /** Re-read your wallets so your card counts follow what you hold on chain. */
  reconcile() {
    return this.http.request<CreateTcgNftReconcileResponse>({ method: 'POST', path: '/v1/tcg/nfts/reconcile' });
  }
}
