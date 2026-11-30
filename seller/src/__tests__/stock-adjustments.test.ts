import { describe, expect, it, vi } from 'vitest';
import { createClient, StockAdjustmentsResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => { calls.push(opts); return {} as unknown; });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('StockAdjustmentsResource', () => {
  it('maps list and adjust onto their v1 routes', async () => {
    const { http, calls } = makeSpy();
    const r = new StockAdjustmentsResource(http);
    await r.list();
    await r.list({ reason: 'lost', from: '2026-01-01', limit: 10, before: undefined });
    await r.adjust('item 1', { delta: -2, reason: 'damaged', note: 'water' }, { idempotencyKey: 'idem-1' });

    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/inventory/adjustments' });
    expect(calls[0]!.query).toBeUndefined();
    expect(calls[1]).toMatchObject({ query: { reason: 'lost', from: '2026-01-01', limit: '10' } });
    expect(calls[2]).toMatchObject({
      method: 'POST',
      path: '/v1/inventory/item%201/adjust',
      body: { delta: -2, reason: 'damaged', note: 'water' },
      idempotencyKey: 'idem-1',
    });
  });

  it('is on the client as stockAdjustments', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.stockAdjustments).toBeInstanceOf(StockAdjustmentsResource);
  });
});
