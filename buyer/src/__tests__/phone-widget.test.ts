/**
 * `phoneWidget.summary()`: the glance the phone widgets show. A GET on the literal v1 path, and the method names its
 * own scope so a caller can check its token first.
 */
import { describe, expect, it, vi } from 'vitest';

import { BUYER_SCOPES, createBuyerClient, SCOPE_BY_METHOD } from '../index.js';

const TOKEN = 'eyJhbGciOiJFZERTQSJ9.eyJzY29wZSI6ImJ1eWVyOm9yZGVyczpyZWFkIn0.c2ln';

describe('phoneWidget', () => {
  it('reads GET /api/v1/buyer/widget/summary', async () => {
    const calls: Array<{ url: string; init: RequestInit }> = [];
    const impl = vi.fn(async (url: URL | string, init: RequestInit) => {
      calls.push({ url: String(url), init });
      const data = {
        asOf: '2026-12-29T12:00:00.000Z',
        currency: 'USD',
        orders: { activeCount: 1, items: [{ id: 'p1', stage: 'in_transit', estimatedDelivery: '2026-12-31' }] },
        priceDrops: { count: 0, items: [] },
        deals: { items: [], nextDrop: null },
        refreshAfterSeconds: 1800,
        links: { ordersPath: '/orders', priceDropsPath: '/watchlist', dealsPath: '/deals', webUrl: 'https://crossly.net/shop' },
      };
      return new Response(JSON.stringify({ data }), { status: 200, headers: { 'content-type': 'application/json' } });
    }) as unknown as typeof fetch;
    const r = await createBuyerClient({ token: TOKEN, fetch: impl }).phoneWidget.summary();
    expect(calls).toHaveLength(1);
    expect(calls[0].init.method).toBe('GET');
    expect(new URL(calls[0].url).pathname).toBe('/api/v1/buyer/widget/summary');
    expect(r.data.orders.items[0].stage).toBe('in_transit');
    expect(r.data.refreshAfterSeconds).toBe(1800);
  });

  it('maps the method to buyer:orders:read, a known scope', () => {
    expect(SCOPE_BY_METHOD['phoneWidget.summary']).toBe('buyer:orders:read');
    expect(BUYER_SCOPES).toContain('buyer:orders:read');
    expect(BUYER_SCOPES).toContain('buyer:wishlist:read');
  });
});
