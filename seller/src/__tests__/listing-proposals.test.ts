import { describe, expect, it, vi } from 'vitest';
import { createClient, ListingProposalsResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('ListingProposalsResource', () => {
  it('maps every call onto its v1 route', async () => {
    const { http, calls } = makeSpy();
    const r = new ListingProposalsResource(http);
    await r.list();
    await r.list({ status: 'open', limit: 5 });
    await r.get('p 1');
    await r.create({ listingIds: ['l1'], generate: { fields: ['title'] } }, { idempotencyKey: 'k1' });
    await r.apply('p1', { all: true });
    await r.reject('p1', { itemIds: ['i1'] });
    await r.regenerate('p1', { instructions: 'Shorter' });

    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/listings/proposals' });
    expect(calls[0]!.query).toBeUndefined();
    expect(calls[1]).toMatchObject({ query: { status: 'open', limit: '5' } });
    expect(calls[2]).toMatchObject({ method: 'GET', path: '/v1/listings/proposals/p%201' });
    expect(calls[3]).toMatchObject({
      method: 'POST',
      path: '/v1/listings/proposals',
      body: { listingIds: ['l1'], generate: { fields: ['title'] } },
      idempotencyKey: 'k1',
    });
    expect(calls[4]).toMatchObject({ method: 'POST', path: '/v1/listings/proposals/p1/apply', body: { all: true } });
    expect(calls[5]).toMatchObject({ method: 'POST', path: '/v1/listings/proposals/p1/reject', body: { itemIds: ['i1'] } });
    expect(calls[6]).toMatchObject({ method: 'POST', path: '/v1/listings/proposals/p1/regenerate', body: { instructions: 'Shorter' } });
  });

  it('is on the client as listingProposals', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.listingProposals).toBeInstanceOf(ListingProposalsResource);
  });
});
