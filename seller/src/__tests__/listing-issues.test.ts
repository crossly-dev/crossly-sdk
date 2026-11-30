import { describe, expect, it, vi } from 'vitest';
import { createClient, ListingIssuesResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

const KEY = 'qty_mismatch.11111111-1111-4111-8111-111111111111.22222222-2222-4222-8222-222222222222';

describe('ListingIssuesResource', () => {
  it('maps list, fix and dismiss onto their v1 routes', async () => {
    const { http, calls } = makeSpy();
    const r = new ListingIssuesResource(http);
    await r.list();
    await r.list({ type: 'price_drift', limit: 10 });
    await r.fix(KEY, { idempotencyKey: 'k1' });
    await r.dismiss(KEY, 'forever');

    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/listings/issues' });
    expect(calls[0]!.query).toBeUndefined();
    expect(calls[1]).toMatchObject({ query: { type: 'price_drift', limit: '10' } });
    expect(calls[2]).toMatchObject({ method: 'POST', path: `/v1/listings/issues/${KEY}/fix`, idempotencyKey: 'k1' });
    expect(calls[3]).toMatchObject({ method: 'POST', path: `/v1/listings/issues/${KEY}/dismiss`, body: { days: 'forever' } });
  });

  it('is on the client as listingIssues', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.listingIssues).toBeInstanceOf(ListingIssuesResource);
  });
});
