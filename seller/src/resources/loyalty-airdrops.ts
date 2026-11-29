/**
 * Loyalty NFT airdrops (api routes/v1/write/loyalty-airdrops.ts, docs/TRADE-PLATFORM.md §D4 `nft_airdrop`): the
 * tokens your tiers earned members, sent from your own launch owner wallet. Crossly prepares the mint and reads the
 * receipt; it never signs. `customers:read` / `customers:write`.
 */
import type { HttpClient } from './_shared.js';

export type LoyaltyAirdropStatus = 'queued' | 'submitted' | 'sent' | 'failed' | 'cancelled';

export interface LoyaltyAirdrop {
  id: string;
  grantId: string;
  buyerUserId: string;
  buyerName: string | null;
  collectionId: string;
  quantity: number;
  status: LoyaltyAirdropStatus;
  chain: string | null;
  recipient: string | null;
  launchId: string | null;
  /** EVM: the transaction hash. Solana: the first mint's signature (all of them in `signatures`). */
  txHash: string | null;
  signatures: string[];
  attempts: number;
  checks: number;
  error: string | null;
  createdAt: string;
  submittedAt: string | null;
  sentAt: string | null;
}

/** What `prepare` returns: an EVM call for the launch owner wallet, or Solana mint transactions to sign and send. */
export type LoyaltyAirdropTx =
  | { id: string; chain: string; from: string; to: string; data: string; recipient: string; quantity: number }
  | {
      id: string;
      chain: 'solana';
      from: string;
      recipient: string;
      quantity: number;
      /** One Crossly-co-signed mint per token: sign each with the launch owner wallet, send, then `submit` the signatures. */
      txs: Array<{ asset: string; transactionBase64: string }>;
      lastValidBlockHeight: number;
    };

export class LoyaltyAirdropsResource {
  constructor(private readonly http: HttpClient) {}
  /** The queue, newest first. */
  list(query?: { status?: LoyaltyAirdropStatus; limit?: number }) {
    return this.http.request<{ data: LoyaltyAirdrop[] }>({ method: 'GET', path: '/v1/loyalty/airdrops', query });
  }
  get(id: string) {
    return this.http.request<{ data: LoyaltyAirdrop }>({ method: 'GET', path: `/v1/loyalty/airdrops/${encodeURIComponent(id)}` });
  }
  /** The transaction your launch owner wallet sends. */
  prepare(id: string) {
    return this.http.request<{ data: LoyaltyAirdropTx }>({ method: 'POST', path: `/v1/loyalty/airdrops/${encodeURIComponent(id)}/prepare`, body: {} });
  }
  /** Record the broadcast hash; the receipt is read now and on a schedule. */
  /** EVM: the transaction hash (a string). Solana: the mint signatures, one per token (an array). */
  submit(id: string, sent: string | string[]) {
    const body = Array.isArray(sent) ? { signatures: sent } : { txHash: sent };
    return this.http.request<{ data: LoyaltyAirdrop }>({ method: 'POST', path: `/v1/loyalty/airdrops/${encodeURIComponent(id)}/submit`, body });
  }
  /** Read the receipt again now. */
  check(id: string) {
    return this.http.request<{ data: LoyaltyAirdrop }>({ method: 'POST', path: `/v1/loyalty/airdrops/${encodeURIComponent(id)}/check`, body: {} });
  }
  /** Cancel a queued or failed airdrop. */
  cancel(id: string) {
    return this.http.request<{ data: LoyaltyAirdrop }>({ method: 'POST', path: `/v1/loyalty/airdrops/${encodeURIComponent(id)}/cancel`, body: {} });
  }
}
