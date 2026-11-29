/**
 * The round-14 prediction methods (on VaultMarketsPredictionsResource through
 * its base) hit their literal v1 paths, ids encoded, bodies and queries
 * passed through.
 */
import { describe, expect, it, vi } from 'vitest';
import { VaultMarketsPredictionsResource } from '../resources/vault-markets-predictions.js';
import type { HttpClient } from '../client.js';

describe('VaultMarketsPredictionsResource round 14', () => {
  it('maps every verb to its route', async () => {
    const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown }> = [];
    const http = { request: vi.fn(async (opts) => { calls.push(opts); return {} as unknown; }) } as unknown as HttpClient;
    const r = new VaultMarketsPredictionsResource(http);
    await r.event('e/1', { venue: 'paper' });
    await r.conversions();
    await r.convert({ eventId: 'e', kind: 'split', sets: 2, venue: 'paper' });
    await r.comboRfqs({ venue: 'paper' });
    await r.comboRfq('r1');
    await r.requestCombo({ legs: [{ marketId: 'a', side: 'yes' }, { marketId: 'b', side: 'no' }], contracts: 5 });
    await r.quoteCombo('r1', 20);
    await r.acceptCombo('r1', 'q1');
    await r.cancelComboRfq('r1');
    await r.combos({ status: 'open' });
    await r.myComboRfqs();
    await r.combo('c 1');
    await r.checkProposal({ underlyingKind: 'index', underlyingRef: 'pkmn', shape: 'close_above', strike: 1200, expiryDay: '2026-12-31' });
    await r.proposals();
    await r.propose({ underlyingKind: 'index', underlyingRef: 'pkmn', shape: 'close_above', strike: 1200, expiryDay: '2026-12-31' });
    await r.withdrawProposal('p1');
    await r.listedProposals();
    await r.comments({ marketId: 'm' });
    await r.postComment({ marketId: 'm', body: 'hi' });
    await r.editComment('k1', 'edited');
    await r.deleteComment('k1');
    await r.reportComment('k1', 'spam');
    await r.forecaster();
    await r.setForecaster({ displayName: 'Ana', public: true });
    await r.forecasts();
    await r.forecast({ marketId: 'm', probabilityPercent: 62 });
    await r.marketForecasts('m');
    await r.leaderboard({ period: 'week', metric: 'brier' });
    await r.forecasterProfile('f1');
    await r.follow('f1');
    await r.unfollow('f1');
    await r.following();
    await r.history('m', { range: '1d' });
    await r.trades('m', { before: 10 });
    await r.amendOrder('o1', { quantity: 3 });
    await r.batchOrders([{ marketId: 'm', action: 'buy_yes', priceCents: 40, quantity: 1, venue: 'paper' }]);
    await r.batchCancel(['o1', 'o2']);
    await r.closePosition({ marketId: 'm', venue: 'paper' });
    await r.closeAll({ venue: 'paper' });
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/vault-markets/predictions/events/e%2F1',
      'GET /v1/vault-markets/predictions/conversions',
      'POST /v1/vault-markets/predictions/conversions',
      'GET /v1/vault-markets/predictions/combos/rfqs',
      'GET /v1/vault-markets/predictions/combos/rfqs/r1',
      'POST /v1/vault-markets/predictions/combos/rfqs',
      'POST /v1/vault-markets/predictions/combos/rfqs/r1/quotes',
      'POST /v1/vault-markets/predictions/combos/rfqs/r1/accept',
      'POST /v1/vault-markets/predictions/combos/rfqs/r1/cancel',
      'GET /v1/vault-markets/predictions/combos',
      'GET /v1/vault-markets/predictions/combos/my-rfqs',
      'GET /v1/vault-markets/predictions/combos/c%201',
      'POST /v1/vault-markets/predictions/proposals/check',
      'GET /v1/vault-markets/predictions/proposals',
      'POST /v1/vault-markets/predictions/proposals',
      'POST /v1/vault-markets/predictions/proposals/p1/withdraw',
      'GET /v1/vault-markets/predictions/proposals/listed',
      'GET /v1/vault-markets/predictions/comments',
      'POST /v1/vault-markets/predictions/comments',
      'PATCH /v1/vault-markets/predictions/comments/k1',
      'DELETE /v1/vault-markets/predictions/comments/k1',
      'POST /v1/vault-markets/predictions/comments/k1/report',
      'GET /v1/vault-markets/predictions/forecaster',
      'PUT /v1/vault-markets/predictions/forecaster',
      'GET /v1/vault-markets/predictions/forecasts',
      'POST /v1/vault-markets/predictions/forecasts',
      'GET /v1/vault-markets/predictions/markets/m/forecasts',
      'GET /v1/vault-markets/predictions/leaderboard',
      'GET /v1/vault-markets/predictions/forecasters/f1',
      'POST /v1/vault-markets/predictions/forecasters/f1/follow',
      'DELETE /v1/vault-markets/predictions/forecasters/f1/follow',
      'GET /v1/vault-markets/predictions/following',
      'GET /v1/vault-markets/predictions/markets/m/history',
      'GET /v1/vault-markets/predictions/markets/m/trades',
      'POST /v1/vault-markets/predictions/orders/o1/amend',
      'POST /v1/vault-markets/predictions/orders/batch',
      'POST /v1/vault-markets/predictions/orders/batch-cancel',
      'POST /v1/vault-markets/predictions/positions/close',
      'POST /v1/vault-markets/predictions/positions/close-all',
    ]);
    expect(calls[0]!.query).toEqual({ venue: 'paper' });
    expect(calls[6]!.body).toEqual({ priceCents: 20 });
    expect(calls[7]!.body).toEqual({ quoteId: 'q1' });
    expect(calls[19]!.body).toEqual({ body: 'edited' });
    expect(calls[21]!.body).toEqual({ reason: 'spam' });
    expect(calls[34]!.body).toEqual({ quantity: 3 });
    expect(calls[36]!.body).toEqual({ orderIds: ['o1', 'o2'] });
  });

  it('keeps the round-13 methods on the same object', async () => {
    const http = { request: vi.fn(async () => ({})) } as unknown as HttpClient;
    const r = new VaultMarketsPredictionsResource(http);
    await r.home();
    expect((http.request as ReturnType<typeof vi.fn>).mock.calls[0]![0]).toMatchObject({ method: 'GET', path: '/v1/vault-markets/predictions' });
  });
});
