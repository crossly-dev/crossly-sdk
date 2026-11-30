import { describe, expect, it, vi } from 'vitest';
import { createClient, ListingPhotosResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('ListingPhotosResource', () => {
  it('route shapes', async () => {
    const { http, calls } = makeSpy();
    const r = new ListingPhotosResource(http);
    await r.cleanup({ listingIds: ['l1'], ops: ['white_bg', 'square_pad'], photoScope: 'cover' }, { idempotencyKey: 'i1' });
    await r.getCleanup('job 1');
    await r.revert('v1', { idempotencyKey: 'i2' });

    expect(calls[0]).toMatchObject({
      method: 'POST',
      path: '/v1/listings/photos/cleanup',
      body: { listingIds: ['l1'], ops: ['white_bg', 'square_pad'], photoScope: 'cover' },
      idempotencyKey: 'i1',
    });
    expect(calls[1]).toMatchObject({ method: 'GET', path: '/v1/listings/photos/cleanup/job%201' });
    expect(calls[2]).toMatchObject({ method: 'POST', path: '/v1/listings/photos/variants/v1/revert', idempotencyKey: 'i2' });
  });

  it('is attached to the client', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.listingPhotos).toBeInstanceOf(ListingPhotosResource);
  });
});
