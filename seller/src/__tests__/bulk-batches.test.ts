import { describe, expect, it, vi } from 'vitest';

import type { HttpClient } from '../client.js';
import { BulkBatchesResource, createClient } from '../index.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('BulkBatchesResource', () => {
  it('route shapes', async () => {
    const { http, calls } = makeSpy();
    const r = new BulkBatchesResource(http);
    await r.list({ limit: 5 });
    await r.get('b1');
    await r.create({ preset: 'pokemon' }, { idempotencyKey: 'k1' });
    await r.update('b1', { stage: 'identify' });
    await r.addItem('b1', { imageUrls: ['https://cdn.test/a.jpg'] }, { idempotencyKey: 'k2' });
    await r.updateItem('i1', { title: 'x' });
    await r.deleteItem('i1');
    await r.updateItems('b1', ['i1'], { priceCents: 100 });
    await r.identify('b1', { route: 'magic' });
    await r.publish('b1', { destinations: ['crossly'], live: true });
    await r.delete('b1');

    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/bulk-batches', query: { limit: 5 } });
    expect(calls[1]).toMatchObject({ method: 'GET', path: '/v1/bulk-batches/b1' });
    expect(calls[2]).toMatchObject({ method: 'POST', path: '/v1/bulk-batches', idempotencyKey: 'k1' });
    expect(calls[3]).toMatchObject({ method: 'PATCH', path: '/v1/bulk-batches/b1', body: { stage: 'identify' } });
    expect(calls[4]).toMatchObject({ method: 'POST', path: '/v1/bulk-batches/b1/items', idempotencyKey: 'k2' });
    expect(calls[5]).toMatchObject({ method: 'PATCH', path: '/v1/bulk-batches/items/i1' });
    expect(calls[6]).toMatchObject({ method: 'DELETE', path: '/v1/bulk-batches/items/i1' });
    expect(calls[7]).toMatchObject({
      method: 'POST',
      path: '/v1/bulk-batches/b1/items/bulk',
      body: { itemIds: ['i1'], patch: { priceCents: 100 } },
    });
    expect(calls[8]).toMatchObject({ method: 'POST', path: '/v1/bulk-batches/b1/identify', body: { route: 'magic' } });
    expect(calls[9]).toMatchObject({
      method: 'POST',
      path: '/v1/bulk-batches/b1/publish',
      body: { destinations: ['crossly'], live: true },
    });
    expect(calls[10]).toMatchObject({ method: 'DELETE', path: '/v1/bulk-batches/b1' });
  });

  it('is attached to the client', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.bulkBatches).toBeInstanceOf(BulkBatchesResource);
  });
});
