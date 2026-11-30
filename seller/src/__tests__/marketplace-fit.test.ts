import { describe, expect, it, vi } from 'vitest';
import { createClient, MarketplaceFitResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('MarketplaceFitResource', () => {
  it('posts the input to /v1/listings/marketplace-fit', async () => {
    const { http, calls } = makeSpy();
    const r = new MarketplaceFitResource(http);
    await r.get({ listingIds: ['l1'] });
    await r.get({ categoryId: 'Shoes', brand: 'Nike', price: 80, platforms: ['ebay'] });
    expect(calls[0]).toEqual({ method: 'POST', path: '/v1/listings/marketplace-fit', body: { listingIds: ['l1'] } });
    expect(calls[1]).toMatchObject({
      method: 'POST',
      path: '/v1/listings/marketplace-fit',
      body: { categoryId: 'Shoes', brand: 'Nike', price: 80, platforms: ['ebay'] },
    });
  });

  it('is attached to the client', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.marketplaceFit).toBeInstanceOf(MarketplaceFitResource);
  });
});
