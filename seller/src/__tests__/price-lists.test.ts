import { describe, expect, it, vi } from 'vitest';

import type { HttpClient } from '../client.js';
import { PriceListsResource } from '../resources/price-lists.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { r: new PriceListsResource({ request } as unknown as HttpClient), calls };
}

describe('PriceListsResource', () => {
  it('maps each method to its /v1 route', async () => {
    const { r, calls } = makeSpy();
    await r.list();
    await r.create({ name: 'A' }, { idempotencyKey: 'k' });
    await r.rename('l 1', { name: 'B' });
    await r.remove('l1');
    await r.addWatches('l1', { watchIds: ['w1'] });
    await r.removeWatch('l1', 'w1');
    await r.exportCsv({ listId: 'l1' });
    await r.importWatches({ text: 'x', targetPriceCents: 100 });
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/price-lists',
      'POST /v1/price-lists',
      'PATCH /v1/price-lists/l%201',
      'DELETE /v1/price-lists/l1',
      'POST /v1/price-lists/l1/watches',
      'DELETE /v1/price-lists/l1/watches/w1',
      'GET /v1/price-lists/export',
      'POST /v1/price-lists/import',
    ]);
    expect(calls[1]?.idempotencyKey).toBe('k');
    expect(calls[6]?.query).toEqual({ listId: 'l1' });
    expect(calls[7]?.body).toEqual({ text: 'x', targetPriceCents: 100 });
  });
});
