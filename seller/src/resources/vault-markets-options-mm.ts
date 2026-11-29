import type { HttpClient, IdempotencyOpts } from './_shared.js';
import type {
  CreateVaultMarketOptionMmHeartbeatResponse,
  CreateVaultMarketOptionMmQuoteResponse,
  DeleteVaultMarketProQuoteResponse,
  ListVaultMarketOptionMmQuotesResponse,
  ListVaultMarketOptionRfqItem,
  ListVaultMarketOptionRfqResponse,
} from '../generated/api-types.js';

// ─── Vault Markets fractional options: market makers and quote requests ─────
//
// `client.vaultMarkets.optionsMm`. Crossly venue only. A maker posts a
// two-sided quote on an option contract (post-only GTC orders behind it,
// market-maker protection counting its fills, cancel-on-disconnect after 30 s
// without a heartbeat); a quote inside 20% of its mid earns liquidity rewards
// (CBX). A request for quote (RFQ) asks makers, the underlying's DMM and LPs
// and approved dealers anonymously; answers are firm for 60 s and an accepted
// one trades through the options book with margin and self-trade prevention.
// Prices are integer cents per contract; `quantity` is in contracts (three
// decimals). Reads need `vault-markets:read`, actions `vault-markets:options`.

export interface VmOptionMakerQuoteSide {
  priceCents: number;
  /** Contracts, up to three decimals. */
  quantity: number;
}

export interface VmOptionMakerQuoteBody {
  contractId: string;
  bid?: VmOptionMakerQuoteSide | null;
  ask?: VmOptionMakerQuoteSide | null;
  cancelOnDisconnect?: boolean;
}

export type VmOptionMakerQuote = CreateVaultMarketOptionMmQuoteResponse;

export interface VmOptionRfqBody {
  contractId: string;
  side: 'buy' | 'sell';
  /** Contracts, up to three decimals. */
  quantity: number;
  /** Your limit per contract (never shown to makers). */
  limitCents?: number | null;
  ttlSec?: number | null;
}

export type VmOptionRfq = ListVaultMarketOptionRfqItem;

export type VmOptionMakerQuoteList = ListVaultMarketOptionMmQuotesResponse;
export type VmOptionRfqList = ListVaultMarketOptionRfqResponse;

const id = (s: string) => encodeURIComponent(s);

export class VaultMarketsOptionsMmResource {
  constructor(private http: HttpClient) {}

  /** Your two-sided option quotes with the orders behind them and the last heartbeat. */
  quotes() {
    return this.http.request<VmOptionMakerQuoteList>({ method: 'GET', path: '/v1/vault-markets/options/mm/quotes' });
  }

  /** Set (replace) a two-sided quote on a contract. */
  setQuote(body: VmOptionMakerQuoteBody, opts: IdempotencyOpts = {}) {
    return this.http.request<VmOptionMakerQuote>({
      method: 'POST',
      path: '/v1/vault-markets/options/mm/quotes',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Pull your quotes on one contract, or all of them. */
  pullQuotes(body: { contractId?: string | null } = {}) {
    return this.http.request<DeleteVaultMarketProQuoteResponse>({
      method: 'POST',
      path: '/v1/vault-markets/options/mm/quotes/pull',
      body,
    });
  }

  /** Keep your quotes alive (cancel-on-disconnect pulls them after 30 s without one). */
  heartbeat() {
    return this.http.request<CreateVaultMarketOptionMmHeartbeatResponse>({
      method: 'POST',
      path: '/v1/vault-markets/options/mm/heartbeat',
    });
  }

  /** Ask for a quote on an option contract. */
  openRfq(body: VmOptionRfqBody, opts: IdempotencyOpts = {}) {
    return this.http.request<VmOptionRfq>({
      method: 'POST',
      path: '/v1/vault-markets/options/rfq',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Your quote requests, newest first. */
  rfqs() {
    return this.http.request<VmOptionRfqList>({ method: 'GET', path: '/v1/vault-markets/options/rfq' });
  }

  /** Open quote requests you can answer. */
  rfqInbox() {
    return this.http.request<VmOptionRfqList>({ method: 'GET', path: '/v1/vault-markets/options/rfq/inbox' });
  }

  /** One quote request (yours with every answer, or one you were sent with your own answer). */
  rfq(rfqId: string) {
    return this.http.request<VmOptionRfq>({ method: 'GET', path: `/v1/vault-markets/options/rfq/${id(rfqId)}` });
  }

  /** Answer a request with a firm price per contract for its full size (60 s). */
  respondRfq(rfqId: string, body: { priceCents: number }) {
    return this.http.request<VmOptionRfq>({
      method: 'POST',
      path: `/v1/vault-markets/options/rfq/${id(rfqId)}/respond`,
      body,
    });
  }

  /** Take a live answer to your request: it trades through the options book. */
  acceptRfq(rfqId: string, body: { responseId: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<VmOptionRfq>({
      method: 'POST',
      path: `/v1/vault-markets/options/rfq/${id(rfqId)}/accept`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Cancel your open request. */
  cancelRfq(rfqId: string) {
    return this.http.request<VmOptionRfq>({
      method: 'POST',
      path: `/v1/vault-markets/options/rfq/${id(rfqId)}/cancel`,
    });
  }

  /** Withdraw your live answer to a request. */
  withdrawRfqResponse(responseId: string) {
    return this.http.request<VmOptionRfq>({
      method: 'POST',
      path: `/v1/vault-markets/options/rfq/responses/${id(responseId)}/withdraw`,
    });
  }
}
