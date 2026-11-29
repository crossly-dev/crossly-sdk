import { describe, expect, it, vi } from 'vitest';
import { createClient, ListingTagsResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('ListingTagsResource', () => {
  it('route shapes', async () => {
    const { http, calls } = makeSpy();
    const r = new ListingTagsResource(http);
    await r.list({ q: 'y2' });
    await r.suggest('l1');
    await r.bulk({ listingIds: ['l1'], add: ['Y2K'], remove: ['old'] }, { idempotencyKey: 'i1' });
    await r.rename({ from: 'y2k', to: 'Y2K' }, { idempotencyKey: 'i2' });
    await r.delete('summer sale', { idempotencyKey: 'i3' });

    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/listings/tags', query: { q: 'y2' } });
    expect(calls[1]).toMatchObject({ method: 'GET', path: '/v1/listings/tags/suggest', query: { listingId: 'l1' } });
    expect(calls[2]).toMatchObject({
      method: 'POST',
      path: '/v1/listings/tags/bulk',
      body: { listingIds: ['l1'], add: ['Y2K'], remove: ['old'] },
      idempotencyKey: 'i1',
    });
    expect(calls[3]).toMatchObject({ method: 'POST', path: '/v1/listings/tags/rename', idempotencyKey: 'i2' });
    expect(calls[4]).toMatchObject({ method: 'DELETE', path: '/v1/listings/tags/summer%20sale', idempotencyKey: 'i3' });
  });

  it('is attached to the client', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.listingTags).toBeInstanceOf(ListingTagsResource);
  });
});
