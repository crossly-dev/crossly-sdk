/**
 * VaultMarketsOptionsResource hits its literal v1 paths, ids encoded.
 */
import { describe, expect, it, vi } from 'vitest';
import { VaultMarketsOptionsResource } from '../resources/vault-markets-options.js';
import type { HttpClient } from '../client.js';

describe('VaultMarketsOptionsResource', () => {
  it('maps every verb to its route', async () => {
    const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
    const http = { request: vi.fn(async (opts) => { calls.push(opts); return {} as unknown; }) } as unknown as HttpClient;
    const r = new VaultMarketsOptionsResource(http);
    const order = { contractId: 'c1', side: 'buy' as const, quantity: 0.125, quoteMode: 'iv' as const, iv: 0.6, tif: 'gtc' as const, clientOrderId: 'my-1' };
    await r.overview();
    await r.series({ status: 'all' });
    await r.chain('a:b/c', { expiry: '2026-10-30' });
    await r.iv('pokemon');
    await r.contract('c/1');
    await r.book('c1', { levels: 5 });
    await r.daily('c1', { days: 7 });
    await r.settlement('c1');
    await r.quote({ contractId: 'c1', side: 'sell', quantity: 1, priceCents: 500 });
    await r.placeOrder(order, { idempotencyKey: 'k1' });
    await r.orders({ status: 'all' });
    await r.cancelOrder('o/1');
    await r.positions({ status: 'all' });
    await r.payoff({ underlying: 'pokemon' });
    await r.margin();
    await r.hedges();
    await r.writeCoveredCall({ vaultItemId: 'u1', contractId: 'c1', priceCents: 400 });
    await r.releaseCoveredUnit('k/1');
    await r.practice();
    await r.placePracticeOrder(order);
    await r.practiceOrders({ status: 'done' });
    await r.cancelPracticeOrder('p1');
    await r.practiceFills({ limit: 10 });
    await r.resetPractice();
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/vault-markets/options',
      'GET /v1/vault-markets/options/series',
      'GET /v1/vault-markets/options/chain/a%3Ab%2Fc',
      'GET /v1/vault-markets/options/iv/pokemon',
      'GET /v1/vault-markets/options/contracts/c%2F1',
      'GET /v1/vault-markets/options/contracts/c1/book',
      'GET /v1/vault-markets/options/contracts/c1/daily',
      'GET /v1/vault-markets/options/contracts/c1/settlement',
      'POST /v1/vault-markets/options/quote',
      'POST /v1/vault-markets/options/orders',
      'GET /v1/vault-markets/options/orders',
      'POST /v1/vault-markets/options/orders/o%2F1/cancel',
      'GET /v1/vault-markets/options/positions',
      'GET /v1/vault-markets/options/payoff',
      'GET /v1/vault-markets/options/margin',
      'GET /v1/vault-markets/options/hedges',
      'POST /v1/vault-markets/options/covered-calls',
      'POST /v1/vault-markets/options/covered-calls/k%2F1/release',
      'GET /v1/vault-markets/options/practice',
      'POST /v1/vault-markets/options/practice/orders',
      'GET /v1/vault-markets/options/practice/orders',
      'POST /v1/vault-markets/options/practice/orders/p1/cancel',
      'GET /v1/vault-markets/options/practice/fills',
      'POST /v1/vault-markets/options/practice/reset',
    ]);
    expect(calls[2]!.query).toEqual({ expiry: '2026-10-30' });
    expect(calls[9]!.body).toEqual(order);
    expect(calls[9]!.idempotencyKey).toBe('k1');
    expect(calls[13]!.query).toEqual({ underlying: 'pokemon' });
    expect(calls[16]!.body).toEqual({ vaultItemId: 'u1', contractId: 'c1', priceCents: 400 });
  });
});

describe('VaultMarketsOptionsMmResource', () => {
  it('maps every verb to its route', async () => {
    const { VaultMarketsOptionsMmResource } = await import('../resources/vault-markets-options-mm.js');
    const calls: Array<{ method: string; path: string; body?: unknown }> = [];
    const http = { request: vi.fn(async (opts) => { calls.push(opts); return {} as unknown; }) } as unknown as HttpClient;
    const r = new VaultMarketsOptionsMmResource(http);
    await r.quotes();
    await r.setQuote({ contractId: 'c1', bid: { priceCents: 100, quantity: 1 }, ask: { priceCents: 120, quantity: 1 } });
    await r.pullQuotes({ contractId: 'c1' });
    await r.heartbeat();
    await r.openRfq({ contractId: 'c1', side: 'buy', quantity: 0.5 });
    await r.rfqs();
    await r.rfqInbox();
    await r.rfq('r/1');
    await r.respondRfq('r1', { priceCents: 110 });
    await r.acceptRfq('r1', { responseId: 'x1' });
    await r.cancelRfq('r1');
    await r.withdrawRfqResponse('x/1');
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/vault-markets/options/mm/quotes',
      'POST /v1/vault-markets/options/mm/quotes',
      'POST /v1/vault-markets/options/mm/quotes/pull',
      'POST /v1/vault-markets/options/mm/heartbeat',
      'POST /v1/vault-markets/options/rfq',
      'GET /v1/vault-markets/options/rfq',
      'GET /v1/vault-markets/options/rfq/inbox',
      'GET /v1/vault-markets/options/rfq/r%2F1',
      'POST /v1/vault-markets/options/rfq/r1/respond',
      'POST /v1/vault-markets/options/rfq/r1/accept',
      'POST /v1/vault-markets/options/rfq/r1/cancel',
      'POST /v1/vault-markets/options/rfq/responses/x%2F1/withdraw',
    ]);
    expect(calls[8]!.body).toEqual({ priceCents: 110 });
    expect(calls[9]!.body).toEqual({ responseId: 'x1' });
  });
});
