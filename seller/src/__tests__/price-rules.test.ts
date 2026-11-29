/**
 * PriceRulesResource route shapes — pinned so a moved server route fails here.
 */
import { describe, expect, it, vi } from 'vitest';
import { PriceRulesResource, createClient } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => { calls.push(opts); return {} as unknown; });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('PriceRulesResource', () => {
  it('list / upsert / update / delete / preview route shapes', async () => {
    const { http, calls } = makeSpy();
    const r = new PriceRulesResource(http);
    await r.list({ platform: 'ebay' });
    await r.upsert({ platform: 'vinted', adjustPercent: 10, rounding: '99', targetCurrency: 'EUR', fxBufferPercent: 2 }, { idempotencyKey: 'k1' });
    await r.update('r 1', { enabled: false });
    await r.delete('r 1');
    await r.preview({ platforms: ['ebay', 'vinted'], price: 40 });
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/price-rules', query: { platform: 'ebay' } });
    expect(calls[1]).toMatchObject({
      method: 'PUT', path: '/v1/price-rules', idempotencyKey: 'k1',
      body: { platform: 'vinted', adjustPercent: 10, rounding: '99', targetCurrency: 'EUR', fxBufferPercent: 2 },
    });
    expect(calls[2]).toMatchObject({ method: 'PATCH', path: '/v1/price-rules/r%201', body: { enabled: false } });
    expect(calls[3]).toMatchObject({ method: 'DELETE', path: '/v1/price-rules/r%201' });
    expect(calls[4]).toMatchObject({ method: 'POST', path: '/v1/price-rules/preview', body: { platforms: ['ebay', 'vinted'], price: 40 } });
  });

  it('is attached to the client', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client).toHaveProperty('priceRules');
  });
});
