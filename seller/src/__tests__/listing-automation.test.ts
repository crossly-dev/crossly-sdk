import { describe, expect, it, vi } from 'vitest';
import { createClient, ListingAutomationResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => { calls.push(opts); return {} as unknown; });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('ListingAutomationResource', () => {
  it('maps preview and run onto their v1 routes', async () => {
    const { http, calls } = makeSpy();
    const r = new ListingAutomationResource(http);
    const body = { verb: 'offer_likers' as const, listingIds: ['l1'], params: { percent: 15 } };
    await r.preview(body);
    await r.run(body, { idempotencyKey: 'k1' });

    expect(calls[0]).toMatchObject({ method: 'POST', path: '/v1/listings/bulk-automation/preview', body });
    expect(calls[1]).toMatchObject({ method: 'POST', path: '/v1/listings/bulk-automation', body, idempotencyKey: 'k1' });
  });

  it('is on the client', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.listingAutomation).toBeInstanceOf(ListingAutomationResource);
  });
});
