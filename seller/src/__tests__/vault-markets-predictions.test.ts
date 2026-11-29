/**
 * VaultMarketsPredictionsResource hits its literal v1 paths, ids encoded,
 * bodies and queries passed through.
 */
import { describe, expect, it, vi } from 'vitest';
import { VaultMarketsPredictionsResource } from '../resources/vault-markets-predictions.js';
import type { HttpClient } from '../client.js';

describe('VaultMarketsPredictionsResource', () => {
  it('maps every verb to its route', async () => {
    const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown }> = [];
    const http = { request: vi.fn(async (opts) => { calls.push(opts); return {} as unknown; }) } as unknown as HttpClient;
    const r = new VaultMarketsPredictionsResource(http);
    await r.home();
    await r.markets({ index: 'pokemon', status: 'open' });
    await r.market('m/1');
    await r.willItHit({ bookKey: 'k' });
    await r.board({ limit: 5 });
    await r.quote({ marketId: 'm', action: 'buy_yes', quantity: 3 });
    await r.venue();
    await r.rulebook();
    await r.dailyPrices('2026-10-20');
    await r.account();
    await r.openAccount();
    await r.acceptTerms();
    await r.limits();
    await r.setLimits({ dailyLossLimitCents: 5_000 });
    await r.positions({ venue: 'paper' });
    await r.orders({ status: 'open' });
    await r.placeOrder({ marketId: 'm', action: 'buy_no', priceCents: 40, quantity: 2, venue: 'paper' });
    await r.cancelOrder('o 1');
    await r.cancelAll('m');
    await r.disputeSettlement('s1', 'wrong value');
    await r.alerts();
    await r.setAlert({ marketId: 'm', levelPercent: 70, direction: 'above' });
    await r.deleteAlert('a1');
    await r.paper();
    await r.resetPaper();
    await r.missions();
    await r.createCard({ positionId: 'p1' });
    await r.revokeCard('c1');
    await r.makers();
    await r.applyAsMaker({ seriesId: null });
    await r.massQuote({ quotes: [{ marketId: 'm', yesBidCents: 40, yesAskCents: 45, size: 10 }] });
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/vault-markets/predictions',
      'GET /v1/vault-markets/predictions/markets',
      'GET /v1/vault-markets/predictions/markets/m%2F1',
      'GET /v1/vault-markets/predictions/will-it-hit',
      'GET /v1/vault-markets/predictions/board',
      'GET /v1/vault-markets/predictions/quote',
      'GET /v1/vault-markets/predictions/venue',
      'GET /v1/vault-markets/predictions/rulebook',
      'GET /v1/vault-markets/predictions/daily-prices',
      'GET /v1/vault-markets/predictions/account',
      'POST /v1/vault-markets/predictions/account',
      'POST /v1/vault-markets/predictions/terms',
      'GET /v1/vault-markets/predictions/limits',
      'PUT /v1/vault-markets/predictions/limits',
      'GET /v1/vault-markets/predictions/positions',
      'GET /v1/vault-markets/predictions/orders',
      'POST /v1/vault-markets/predictions/orders',
      'POST /v1/vault-markets/predictions/orders/o%201/cancel',
      'POST /v1/vault-markets/predictions/orders/cancel-all',
      'POST /v1/vault-markets/predictions/settlements/s1/dispute',
      'GET /v1/vault-markets/predictions/alerts',
      'POST /v1/vault-markets/predictions/alerts',
      'DELETE /v1/vault-markets/predictions/alerts/a1',
      'GET /v1/vault-markets/predictions/paper',
      'POST /v1/vault-markets/predictions/paper/reset',
      'GET /v1/vault-markets/predictions/missions',
      'POST /v1/vault-markets/predictions/cards',
      'DELETE /v1/vault-markets/predictions/cards/c1',
      'GET /v1/vault-markets/predictions/makers',
      'POST /v1/vault-markets/predictions/makers',
      'POST /v1/vault-markets/predictions/makers/quotes',
    ]);
    expect(calls[1]!.query).toEqual({ index: 'pokemon', status: 'open' });
    expect(calls[5]!.query).toEqual({ marketId: 'm', action: 'buy_yes', quantity: 3 });
    expect(calls[8]!.query).toEqual({ day: '2026-10-20' });
    expect(calls[16]!.body).toEqual({ marketId: 'm', action: 'buy_no', priceCents: 40, quantity: 2, venue: 'paper' });
    expect(calls[18]!.body).toEqual({ marketId: 'm' });
    expect(calls[19]!.body).toEqual({ reason: 'wrong value' });
  });
});
