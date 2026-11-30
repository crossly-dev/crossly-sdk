import { describe, expect, it, vi } from 'vitest';
import { createClient, StockCountsResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => { calls.push(opts); return {} as unknown; });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('StockCountsResource', () => {
  it('maps each method onto its v1 route, url-encoding ids', async () => {
    const { http, calls } = makeSpy();
    const r = new StockCountsResource(http);
    await r.list();
    await r.list({ status: 'open', limit: 10 });
    await r.get('count 1');
    await r.variance('count 1');
    await r.apply('count 1', { markMissingLost: true }, { idempotencyKey: 'idem-1' });

    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/inventory/stock-counts' });
    expect(calls[0]!.query).toBeUndefined();
    expect(calls[1]).toMatchObject({ method: 'GET', path: '/v1/inventory/stock-counts', query: { status: 'open', limit: '10' } });
    expect(calls[2]).toMatchObject({ method: 'GET', path: '/v1/inventory/stock-counts/count%201' });
    expect(calls[3]).toMatchObject({ method: 'GET', path: '/v1/inventory/stock-counts/count%201/variance' });
    expect(calls[4]).toMatchObject({
      method: 'POST',
      path: '/v1/inventory/stock-counts/count%201/apply',
      body: { markMissingLost: true },
      idempotencyKey: 'idem-1',
    });
  });

  it('is on the client as stockCounts', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.stockCounts).toBeInstanceOf(StockCountsResource);
  });
});
