/**
 * The buyer surface moved here from the seller SDK's `client.buyer` (cq-imports-47).
 *
 * Two things matter: each moved namespace hits the same /v1/buyer path it did
 * there, and nothing that spends money came across — this SDK's guarantee.
 */
import { describe, it, expect, vi } from 'vitest';
import { createBuyerClient } from '../index.js';

const TOKEN = 'eyJhbGciOiJFZERTQSJ9.eyJzY29wZSI6ImJ1eWVyOm9yZGVyczpyZWFkIn0.c2ln';

function client() {
  const calls: Array<{ url: string; method: string }> = [];
  const impl = vi.fn(async (url: URL | string, init: RequestInit) => {
    calls.push({ url: String(url), method: init.method ?? 'GET' });
    return new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } });
  }) as unknown as typeof fetch;
  return { c: createBuyerClient({ token: TOKEN, fetch: impl }), calls };
}

const pathOf = (u: string) => new URL(u).pathname;

describe('moved buyer namespaces', () => {
  it('hit the same /v1/buyer paths', async () => {
    const { c, calls } = client();
    await c.catalog.search({ q: 'jacket' } as never);
    await c.catalog.availability('a b');
    await c.monitors.list();
    await c.liveShop.listSessions();
    await c.orders.eligibility('o1');
    await c.orders.list();
    await c.offers.list();
    await c.wishlists.share('w1');
    await c.drops.join('d1');
    await c.liveShows.shipments();
    await c.giftCards.credit();
    expect(calls.map((x) => `${x.method} ${pathOf(x.url).replace(/^\/api/, '')}`)).toEqual([
      'GET /v1/buyer/catalog/search',
      'GET /v1/buyer/catalog/listings/a%20b/availability',
      'GET /v1/buyer/monitors',
      'GET /v1/buyer/scan/sessions',
      expect.stringMatching(/^GET \/v1\/buyer\/orders\/o1\//),
      'GET /v1/buyer/orders',
      expect.stringMatching(/^GET \/v1\/buyer\/offers/),
      expect.stringMatching(/ \/v1\/buyer\/wishlists\/w1\//),
      'POST /v1/buyer/drops/d1/join',
      'GET /v1/buyer/live-shipments',
      expect.stringMatching(/^GET \/v1\/buyer\/gift-cards/),
    ]);
  });

  it('brought nothing that spends money', () => {
    const { c } = client();
    const has = (o: object, k: string) => k in o;
    expect(has(c.auctions, 'bid')).toBe(false);
    expect(has(c.auctions, 'retract')).toBe(false);
    expect(has(c.auctions, 'pay')).toBe(false);
    expect(has(c.orders, 'tip')).toBe(false);
    expect(has(c.giftCards, 'purchase')).toBe(false);
    for (const k of ['layaways', 'rentals', 'subscriptions', 'splits', 'hunts', 'packs', 'vault', 'market', 'purchaseExtras']) {
      expect(has(c, k), k).toBe(false);
    }
  });
});
