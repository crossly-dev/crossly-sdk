import { describe, expect, it, vi } from 'vitest';
import { createClient, InventoryLocationsResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string; storefrontId?: string }> = [];
  const request = vi.fn(async (opts) => { calls.push(opts); return {} as unknown; });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('InventoryLocationsResource', () => {
  it('maps each method onto its v1 route, url-encoding ids', async () => {
    const { http, calls } = makeSpy();
    const r = new InventoryLocationsResource(http);
    await r.list();
    await r.list({ archived: true, storefrontId: 's1' });
    await r.contents('loc 1');
    await r.create({ code: 'A-1', kind: 'bin' }, { idempotencyKey: 'k1' });
    await r.update('loc 1', { capacity: 40 });
    await r.archive('loc 1');
    await r.moveItems({ ids: ['i1'], locationId: 'loc 1' }, { idempotencyKey: 'k2' });

    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/locations' });
    expect(calls[0]!.query).toBeUndefined();
    expect(calls[1]).toMatchObject({ method: 'GET', path: '/v1/locations', query: { archived: 'true' }, storefrontId: 's1' });
    expect(calls[2]).toMatchObject({ method: 'GET', path: '/v1/locations/loc%201/contents' });
    expect(calls[3]).toMatchObject({ method: 'POST', path: '/v1/locations', body: { code: 'A-1', kind: 'bin' }, idempotencyKey: 'k1' });
    expect(calls[4]).toMatchObject({ method: 'PATCH', path: '/v1/locations/loc%201', body: { capacity: 40 } });
    expect(calls[5]).toMatchObject({ method: 'DELETE', path: '/v1/locations/loc%201' });
    expect(calls[6]).toMatchObject({
      method: 'POST',
      path: '/v1/inventory/move',
      body: { ids: ['i1'], locationId: 'loc 1' },
      idempotencyKey: 'k2',
    });
  });

  it('is on the client as inventoryLocations', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.inventoryLocations).toBeInstanceOf(InventoryLocationsResource);
  });
});
