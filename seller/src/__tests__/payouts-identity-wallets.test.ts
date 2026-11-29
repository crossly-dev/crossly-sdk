/**
 * Track P (docs/TRADE-PLATFORM.md §P2 REVISED/§P3): Stripe's verification of the payout account and a store's default
 * selling wallet and wallet balances, as SDK calls (api routes/v1/payouts-identity.ts, routes/v1/write/web3-store-wallets.ts).
 */
import { describe, expect, it, vi } from 'vitest';
import { PayoutResource, Web3HubResource } from '../index.js';
import { WalletContextsResource } from '../resources/wallet-contexts.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; storefrontId?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('payout identity (Stripe Connect)', () => {
  it('reads (fresh as a query) and asks for a link, per store', async () => {
    const { http, calls } = makeSpy();
    const r = new PayoutResource(http);
    await r.identity({}, { storefrontId: 'sf-1' });
    await r.identity({ fresh: true });
    await r.identityLink({ country: 'GB' }, { storefrontId: 'sf-1' });
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/payouts/identity',
      'GET /v1/payouts/identity',
      'POST /v1/payouts/identity/link',
    ]);
    expect((calls[1] as { query?: unknown }).query).toEqual({ fresh: '1' });
    expect(calls[2]!.body).toEqual({ country: 'GB' });
    expect(calls[0]!.storefrontId).toBe('sf-1');
  });
});

describe('store wallets: default and balances', () => {
  it('routes to the store-scoped v1 paths', async () => {
    const { http, calls } = makeSpy();
    const r = new Web3HubResource(http);
    await r.storeWalletBalances({ storefrontId: 'sf-1' });
    await r.setDefaultStoreWallet('w 1', { storefrontId: 'sf-1' });
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/web3/store-wallets/balances',
      'PUT /v1/web3/store-wallets/w%201/default',
    ]);
    expect(calls.every((c) => c.storefrontId === 'sf-1')).toBe(true);
  });
});

describe("a store's Crossly NFTs (R-wallets-12)", () => {
  it('reads the store-scoped v1 path with the store as the header', async () => {
    const { http, calls } = makeSpy();
    await new WalletContextsResource(http).storeCrosslyNfts({ storefrontId: 'sf-1' });
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual(['GET /v1/web3/store-wallets/nfts']);
    expect(calls[0]!.storefrontId).toBe('sf-1');
  });
});
