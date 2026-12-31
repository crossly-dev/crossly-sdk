/**
 * `glance.get()`: the buyer glance a watch shows (docs/BUYER-GLANCE.md). A GET on the literal v1 path with the two
 * caps as query parameters, a flat answer with no envelope, and a scope the method names for itself.
 */
import { describe, expect, it, vi } from 'vitest';

import { BUYER_SCOPES, createBuyerClient, SCOPE_BY_METHOD } from '../index.js';

const TOKEN = 'eyJhbGciOiJFZERTQSJ9.eyJzY29wZSI6ImJ1eWVyOm9yZGVyczpyZWFkIn0.c2ln';

const BODY = {
  generatedAt: '2026-12-30T18:04:11.482Z',
  refreshAfterSeconds: 900,
  headline: { kind: 'order_on_the_way', text: 'On its way: Lamp', title: 'Lamp', count: 1, ref: 'p1' },
  orders: {
    count: 1,
    items: [
      {
        id: 'p1',
        reference: '112-1',
        title: 'Lamp',
        stage: 'in_transit',
        carrier: 'UPS',
        eta: '2026-12-31',
        lastEvent: null,
        shippedAt: null,
        deliveredAt: null,
      },
    ],
  },
  offers: null,
  priceDrops: null,
  unreadMessages: null,
};

function client() {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const impl = vi.fn(async (url: URL | string, init: RequestInit) => {
    calls.push({ url: String(url), init });
    return new Response(JSON.stringify(BODY), { status: 200, headers: { 'content-type': 'application/json' } });
  }) as unknown as typeof fetch;
  return { calls, sdk: createBuyerClient({ token: TOKEN, fetch: impl }) };
}

describe('glance', () => {
  it('reads GET /api/v1/buyer/glance, flat, with no parameters by default', async () => {
    const { calls, sdk } = client();
    const g = await sdk.glance.get();
    expect(calls).toHaveLength(1);
    expect(calls[0].init.method).toBe('GET');
    const url = new URL(calls[0].url);
    expect(url.pathname).toBe('/api/v1/buyer/glance');
    expect(url.search).toBe('');
    expect(g.orders?.items[0].stage).toBe('in_transit');
    expect(g.headline.kind).toBe('order_on_the_way');
    // A section the token may not read is null, not an error.
    expect(g.offers).toBeNull();
    expect(g.unreadMessages).toBeNull();
  });

  it('sends orders and limit, a zero included', async () => {
    const { calls, sdk } = client();
    await sdk.glance.get({ orders: 0, limit: 2 });
    const url = new URL(calls[0].url);
    expect(url.searchParams.get('orders')).toBe('0');
    expect(url.searchParams.get('limit')).toBe('2');
  });

  it('maps the method to buyer:orders:read, a known scope', () => {
    expect(SCOPE_BY_METHOD['glance.get']).toBe('buyer:orders:read');
    expect(BUYER_SCOPES).toContain('buyer:orders:read');
  });
});
