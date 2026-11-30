import { describe, expect, it, vi } from 'vitest';
import { createClient, InventoryKitsResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('InventoryKitsResource', () => {
  it('maps get onto GET /v1/inventory/:id/kit', async () => {
    const { http, calls } = makeSpy();
    await new InventoryKitsResource(http).get('item 1');
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/inventory/item%201/kit' });
  });

  it('maps set onto PUT /v1/inventory/:id/kit with the body and idempotency key', async () => {
    const { http, calls } = makeSpy();
    const body = { components: [{ componentItemId: 'c1', qty: 2 }], syncMarketplaces: false };
    await new InventoryKitsResource(http).set('k1', body, { idempotencyKey: 'idem-1' });
    expect(calls[0]).toMatchObject({ method: 'PUT', path: '/v1/inventory/k1/kit', body, idempotencyKey: 'idem-1' });
  });

  it('is on the client as inventoryKits', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.inventoryKits).toBeInstanceOf(InventoryKitsResource);
  });
});
