import { describe, expect, it, vi } from 'vitest';
import { createClient, InventoryHoldsResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => { calls.push(opts); return {} as unknown; });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('InventoryHoldsResource', () => {
  it('maps each method onto its v1 route, url-encoding ids', async () => {
    const { http, calls } = makeSpy();
    const r = new InventoryHoldsResource(http);
    await r.list('item 1');
    await r.list('item 1', { history: true });
    await r.release('hold 1', { reason: 'cancelled' }, { idempotencyKey: 'idem-1' });
    await r.issues();

    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/inventory/item%201/holds' });
    expect(calls[0]!.query).toBeUndefined();
    expect(calls[1]).toMatchObject({ method: 'GET', path: '/v1/inventory/item%201/holds', query: { history: 'true' } });
    expect(calls[2]).toMatchObject({
      method: 'POST',
      path: '/v1/inventory/holds/hold%201/release',
      body: { reason: 'cancelled' },
      idempotencyKey: 'idem-1',
    });
    expect(calls[3]).toMatchObject({ method: 'GET', path: '/v1/inventory/holds/issues' });
  });

  it('is on the client as inventoryHolds', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.inventoryHolds).toBeInstanceOf(InventoryHoldsResource);
  });
});
