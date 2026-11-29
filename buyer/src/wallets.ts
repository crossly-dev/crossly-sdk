/**
 * Your wallets, buyer side (spec CW5): the perks the NFTs in your linked wallets and Crossly wallet unlock.
 *
 * READ ONLY. Checkout applies the best perk by itself (perks never stack with each other); nothing here spends.
 */
import type { BuyerHttpClient } from './client.js';
import type { ListEnvelope } from './types.js';

/** One perk your wallets unlock. */
export interface WalletPerk {
  /** `deal`: a shop's Collection holders deal. `collection_perk`: a creator shop perk set when the collection was minted. */
  kind: 'deal' | 'collection_perk';
  sellerUserId: string;
  /** The shop the deal belongs to; null for a creator perk (all the creator's shops). */
  storefrontId: string | null;
  chain: string;
  contract: string;
  collectionName: string | null;
  /** Percent off in basis points (1000 = 10%). */
  percentOffBps: number;
}

export class WalletsResource {
  constructor(private http: BuyerHttpClient) {}

  /** The perks your wallets unlock, best first. Requires `buyer:wallet:read`. */
  perks() {
    return this.http.request<ListEnvelope<WalletPerk>>({ method: 'GET', path: '/v1/buyer/wallet/perks' });
  }
}
