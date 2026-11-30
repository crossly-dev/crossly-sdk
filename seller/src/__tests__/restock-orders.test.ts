import { describe, expect, it, vi } from 'vitest';
import { createClient, RestockOrdersResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => { calls.push(opts); return {} as unknown; });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('RestockOrdersResource', () => {
  it('maps each method onto its v1 route, url-encoding ids', async () => {
    const { http, calls } = makeSpy();
    const r = new RestockOrdersResource(http);
    await r.list();
    await r.list({ status: 'ordered', limit: 5 });
    await r.get('po 1');
    await r.create({ supplierName: 'Acme', lines: [{ inventoryItemId: 'i1', qty: 2, unitCostCents: 500 }] }, { idempotencyKey: 'k1' });
    await r.update('po 1', { status: 'ordered' });
    await r.delete('po 1');
    await r.receive('po 1', { lines: [{ lineId: 'l1', qty: 1 }] }, { idempotencyKey: 'k2' });
    await r.payWithFunding('po 1', { acceptedAprBps: 1200 });

    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/restock-orders' });
    expect(calls[0]!.query).toBeUndefined();
    expect(calls[1]).toMatchObject({ method: 'GET', path: '/v1/restock-orders', query: { status: 'ordered', limit: '5' } });
    expect(calls[2]).toMatchObject({ method: 'GET', path: '/v1/restock-orders/po%201' });
    expect(calls[3]).toMatchObject({ method: 'POST', path: '/v1/restock-orders', idempotencyKey: 'k1', body: { supplierName: 'Acme' } });
    expect(calls[4]).toMatchObject({ method: 'PATCH', path: '/v1/restock-orders/po%201', body: { status: 'ordered' } });
    expect(calls[5]).toMatchObject({ method: 'DELETE', path: '/v1/restock-orders/po%201' });
    expect(calls[6]).toMatchObject({ method: 'POST', path: '/v1/restock-orders/po%201/receive', idempotencyKey: 'k2' });
    expect(calls[7]).toMatchObject({ method: 'POST', path: '/v1/restock-orders/po%201/pay-with-funding', body: { acceptedAprBps: 1200 } });
  });

  it('is on the client as restockOrders', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.restockOrders).toBeInstanceOf(RestockOrdersResource);
  });
});
