/**
 * Vault Shares round 14 on the SDK: every verb reaches its literal v1 path
 * (ids encoded, bodies as given), through client.vaultMarkets.shares.
 */
import { describe, expect, it, vi } from 'vitest';
import { VaultMarketsSharesResource } from '../resources/vault-markets-shares.js';
import type { HttpClient } from '../client.js';

describe('Vault Shares round 14 (SDK)', () => {
  it('maps every verb to its route', async () => {
    const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown }> = [];
    const http = { request: vi.fn(async (opts) => { calls.push(opts); return {} as unknown; }) } as unknown as HttpClient;
    const r = new VaultMarketsSharesResource(http);
    await r.drops({ limit: 5 });
    await r.watch('s 1', { kind: 'notify' });
    await r.unwatch('s1', 'waitlist');
    await r.history('s1', { interval: '1w' });
    await r.appraisals('s1');
    await r.updates('s1');
    await r.postUpdate('s1', { kind: 'story', title: 'How it was found', body: 'In an attic.' });
    await r.perks('s1');
    await r.room('s1', { limit: 10 });
    await r.postToRoom('s1', 'hello holders');
    await r.hideRoomPost('p1', 'posted by mistake');
    await r.bookViewing('d1', { guests: 1 });
    await r.cancelViewing('b1');
    await r.gifts();
    await r.giveShares('s1', { to: '@sam', shares: 2 });
    await r.acceptGift('g1');
    await r.declineGift('g1');
    await r.cancelGift('g1');
    await r.autoInvestPlans();
    await r.startAutoInvest({ amountCents: 2_500, every: 'weekly', seriesIds: ['s1'] });
    await r.updateAutoInvest('p1', { status: 'paused' });
    await r.runAutoInvest('p1');
    await r.autoInvestRuns('p1');
    await r.baskets();
    await r.basket('grails');
    await r.buyBasket('grails', { amountCents: 10_000 });
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/vault-markets/shares/drops',
      'POST /v1/vault-markets/shares/series/s%201/watch',
      'POST /v1/vault-markets/shares/series/s1/unwatch',
      'GET /v1/vault-markets/shares/series/s1/history',
      'GET /v1/vault-markets/shares/series/s1/appraisals',
      'GET /v1/vault-markets/shares/series/s1/updates',
      'POST /v1/vault-markets/shares/series/s1/updates',
      'GET /v1/vault-markets/shares/series/s1/perks',
      'GET /v1/vault-markets/shares/series/s1/room',
      'POST /v1/vault-markets/shares/series/s1/room',
      'POST /v1/vault-markets/shares/room/p1/hide',
      'POST /v1/vault-markets/shares/viewings/d1/book',
      'POST /v1/vault-markets/shares/viewing-bookings/b1/cancel',
      'GET /v1/vault-markets/shares/gifts',
      'POST /v1/vault-markets/shares/series/s1/gifts',
      'POST /v1/vault-markets/shares/gifts/g1/accept',
      'POST /v1/vault-markets/shares/gifts/g1/decline',
      'POST /v1/vault-markets/shares/gifts/g1/cancel',
      'GET /v1/vault-markets/shares/auto-invest',
      'POST /v1/vault-markets/shares/auto-invest',
      'POST /v1/vault-markets/shares/auto-invest/p1/update',
      'POST /v1/vault-markets/shares/auto-invest/p1/run',
      'GET /v1/vault-markets/shares/auto-invest/p1/runs',
      'GET /v1/vault-markets/shares/baskets',
      'GET /v1/vault-markets/shares/baskets/grails',
      'POST /v1/vault-markets/shares/baskets/grails/buy',
    ]);
    expect(calls[1]!.body).toEqual({ kind: 'notify' });
    expect(calls[2]!.body).toEqual({ kind: 'waitlist' });
    expect(calls[3]!.query).toEqual({ interval: '1w' });
    expect(calls[9]!.body).toEqual({ body: 'hello holders' });
    expect(calls[14]!.body).toEqual({ to: '@sam', shares: 2 });
  });
});
