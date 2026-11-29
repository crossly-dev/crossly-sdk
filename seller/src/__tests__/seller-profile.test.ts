import { describe, expect, it, vi } from 'vitest';

import type { HttpClient } from '../client.js';
import { createClient, SellerProfileResource } from '../index.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('SellerProfileResource', () => {
  it('maps every method to its /v1 route', async () => {
    const { http, calls } = makeSpy();
    const r = new SellerProfileResource(http);
    await r.get();
    await r.saveDraft({ version: 1 });
    await r.publish({ label: 'Spring' }, { idempotencyKey: 'i1' });
    await r.sources();
    await r.stats({ keys: ['gmv', 'items_sold'], timeframe: '12mo', display: 'rounded' });
    await r.milestones();
    await r.createShareCard({ kind: 'stat', ref: { key: 'gmv', timeframe: '12mo' } }, { idempotencyKey: 'i2' });
    await r.publicProfile('kicks by jo');

    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/profile' });
    expect(calls[1]).toMatchObject({ method: 'PUT', path: '/v1/profile/document', body: { document: { version: 1 } } });
    expect(calls[2]).toMatchObject({ method: 'POST', path: '/v1/profile/publish', body: { label: 'Spring' }, idempotencyKey: 'i1' });
    expect(calls[3]).toMatchObject({ method: 'GET', path: '/v1/profile/sources' });
    expect(calls[4]).toMatchObject({
      method: 'GET',
      path: '/v1/profile/stats',
      query: { keys: 'gmv,items_sold', timeframe: '12mo', display: 'rounded' },
    });
    expect(calls[5]).toMatchObject({ method: 'GET', path: '/v1/profile/milestones' });
    expect(calls[6]).toMatchObject({ method: 'POST', path: '/v1/profile/share-cards', idempotencyKey: 'i2' });
    expect(calls[7]).toMatchObject({ method: 'GET', path: '/v1/sellers/kicks%20by%20jo/profile' });
  });

  it('accepts keys as a ready comma list', async () => {
    const { http, calls } = makeSpy();
    await new SellerProfileResource(http).stats({ keys: 'rating' });
    expect(calls[0]).toMatchObject({ query: { keys: 'rating' } });
  });

  it('is attached to the client', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.sellerProfile).toBeInstanceOf(SellerProfileResource);
  });
});
