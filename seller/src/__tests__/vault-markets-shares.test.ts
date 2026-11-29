/**
 * VaultMarketsSharesResource hits its literal v1 paths, ids encoded, bodies as given.
 */
import { describe, expect, it, vi } from 'vitest';
import { VaultMarketsSharesResource } from '../resources/vault-markets-shares.js';
import { VaultMarketsResource } from '../resources/vault-markets.js';
import type { HttpClient } from '../client.js';

describe('VaultMarketsSharesResource', () => {
  it('maps every verb to its route', async () => {
    const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
    const http = { request: vi.fn(async (opts) => { calls.push(opts); return {} as unknown; }) } as unknown as HttpClient;
    const r = new VaultMarketsSharesResource(http);
    await r.rules();
    await r.series({ status: 'offering' });
    await r.get('s/1');
    await r.book('s1');
    await r.tape('s1');
    await r.mine();
    await r.world();
    await r.subscriptions();
    await r.investor();
    await r.openInvestor({ acceptTerms: 'vs-1', accredited: true });
    await r.preview({ vaultItemId: 'u1' });
    await r.propose({ vaultItemId: 'u1', retainedShares: 100 }, { idempotencyKey: 'k1' });
    await r.withdrawProposal('s1');
    await r.subscribe('s1', { shares: 10, requestId: 'req-00001' });
    await r.cancelSubscription('sub1');
    await r.orders({ open: true });
    await r.placeOrder('s1', { side: 'buy', type: 'limit', shares: 5, limitCents: 500 });
    await r.cancelOrder('o1');
    await r.offerBuyout('s1', { offerCents: 110_000 });
    await r.vote('b1', 'yes');
    await r.fundBuyout('b1');
    await r.withdrawBuyout('b1');
    await r.recombine('s1', { withdraw: { speed: 'standard' } });
    await r.paperAccount();
    await r.paperBook('s1');
    await r.paperOrder('s1', { side: 'sell', type: 'market', shares: 1 });
    await r.paperCancel('po1');
    await r.paperSubscribe('s1', 3);
    await r.paperReset();
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/vault-markets/shares',
      'GET /v1/vault-markets/shares/series',
      'GET /v1/vault-markets/shares/series/s%2F1',
      'GET /v1/vault-markets/shares/series/s1/book',
      'GET /v1/vault-markets/shares/series/s1/tape',
      'GET /v1/vault-markets/shares/me',
      'GET /v1/vault-markets/shares/world',
      'GET /v1/vault-markets/shares/subscriptions',
      'GET /v1/vault-markets/shares/investor',
      'POST /v1/vault-markets/shares/investor',
      'GET /v1/vault-markets/shares/preview',
      'POST /v1/vault-markets/shares/series',
      'POST /v1/vault-markets/shares/series/s1/withdraw-proposal',
      'POST /v1/vault-markets/shares/series/s1/subscribe',
      'POST /v1/vault-markets/shares/subscriptions/sub1/cancel',
      'GET /v1/vault-markets/shares/orders',
      'POST /v1/vault-markets/shares/series/s1/orders',
      'POST /v1/vault-markets/shares/orders/o1/cancel',
      'POST /v1/vault-markets/shares/series/s1/buyouts',
      'POST /v1/vault-markets/shares/buyouts/b1/vote',
      'POST /v1/vault-markets/shares/buyouts/b1/fund',
      'POST /v1/vault-markets/shares/buyouts/b1/withdraw',
      'POST /v1/vault-markets/shares/series/s1/recombine',
      'GET /v1/vault-markets/shares/paper',
      'GET /v1/vault-markets/shares/paper/series/s1/book',
      'POST /v1/vault-markets/shares/paper/series/s1/orders',
      'POST /v1/vault-markets/shares/paper/orders/po1/cancel',
      'POST /v1/vault-markets/shares/paper/series/s1/subscribe',
      'POST /v1/vault-markets/shares/paper/reset',
    ]);
    expect(calls[1]!.query).toEqual({ status: 'offering' });
    expect(calls[11]!.idempotencyKey).toBe('k1');
    expect(calls[13]!.body).toEqual({ shares: 10, requestId: 'req-00001' });
    expect(calls[16]!.body).toEqual({ side: 'buy', type: 'limit', shares: 5, limitCents: 500 });
    expect(calls[19]!.body).toEqual({ choice: 'yes' });
    expect(calls[27]!.body).toEqual({ shares: 3 });
  });

  it('hangs off client.vaultMarkets.shares', () => {
    const http = { request: vi.fn() } as unknown as HttpClient;
    expect(new VaultMarketsResource(http).shares).toBeInstanceOf(VaultMarketsSharesResource);
  });
});
