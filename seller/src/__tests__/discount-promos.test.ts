import { describe, expect, it, vi } from 'vitest';
import { createClient, DiscountPromosResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => { calls.push(opts); return {} as unknown; });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('DiscountPromosResource', () => {
  it('maps the sales calls onto /v1/discounts/sales', async () => {
    const { http, calls } = makeSpy();
    const r = new DiscountPromosResource(http);
    const sale = { name: 'Summer', discountType: 'percent' as const, percentOff: 20, endsAt: '2026-12-01T00:00:00.000Z' };
    await r.listSales({ status: 'live' });
    await r.createSale(sale, { idempotencyKey: 'k1' });
    await r.endSale('s 1');

    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/discounts/sales', query: { status: 'live' } });
    expect(calls[1]).toMatchObject({ method: 'POST', path: '/v1/discounts/sales', body: sale, idempotencyKey: 'k1' });
    expect(calls[2]).toMatchObject({ method: 'POST', path: '/v1/discounts/sales/s%201/end' });
  });

  it('maps the offer-rule calls onto /v1/discounts/offer-rules', async () => {
    const { http, calls } = makeSpy();
    const r = new DiscountPromosResource(http);
    const rules = { bands: [{ minCents: 0, maxCents: null, percentOff: 10 }], platforms: [{ platform: 'poshmark', enabled: true }] };
    await r.getOfferRules();
    await r.saveOfferRules(rules);
    await r.offerRulesActivity({ page: 2 });
    await r.sendCrosslyOffersNow({ percentOff: 15 }, { idempotencyKey: 'k2' });

    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/discounts/offer-rules' });
    expect(calls[1]).toMatchObject({ method: 'PUT', path: '/v1/discounts/offer-rules', body: rules });
    expect(calls[2]).toMatchObject({ method: 'GET', path: '/v1/discounts/offer-rules/activity', query: { page: 2 } });
    expect(calls[3]).toMatchObject({ method: 'POST', path: '/v1/discounts/offer-rules/send-now', body: { percentOff: 15 }, idempotencyKey: 'k2' });
  });

  it('is on the client', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.discountPromos).toBeInstanceOf(DiscountPromosResource);
  });
});
