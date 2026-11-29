import { describe, expect, it, vi } from 'vitest';
import { createClient, ListingReadinessResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; query?: unknown }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('ListingReadinessResource', () => {
  it('route shape', async () => {
    const { http, calls } = makeSpy();
    const r = new ListingReadinessResource(http);
    await r.check('l 1');
    await r.check('l1', ['ebay', 'mercari']);
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/listings/l%201/readiness' });
    expect(calls[1]).toMatchObject({ method: 'GET', path: '/v1/listings/l1/readiness', query: { platforms: 'ebay,mercari' } });
  });

  it('is attached to the client', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.listingReadiness).toBeInstanceOf(ListingReadinessResource);
  });
});
