import { describe, expect, it, vi } from 'vitest';
import { createClient, ListingRevisionsResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('ListingRevisionsResource', () => {
  it('maps every call onto its v1 route', async () => {
    const { http, calls } = makeSpy();
    const r = new ListingRevisionsResource(http);
    await r.list('l 1');
    await r.list('l1', { limit: 5, before: 'cur' });
    await r.restore('l1', 'r 1', { idempotencyKey: 'k1' });
    await r.listChangeSets({ source: 'bulk_edit' });
    await r.getChangeSet('cs1');
    await r.revertChangeSet('cs1', { idempotencyKey: 'k2' });

    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/listings/l%201/revisions' });
    expect(calls[0]!.query).toBeUndefined();
    expect(calls[1]).toMatchObject({ query: { limit: '5', before: 'cur' } });
    expect(calls[2]).toMatchObject({
      method: 'POST',
      path: '/v1/listings/l1/revisions/r%201/restore',
      idempotencyKey: 'k1',
    });
    expect(calls[3]).toMatchObject({ method: 'GET', path: '/v1/listings/change-sets', query: { source: 'bulk_edit' } });
    expect(calls[4]).toMatchObject({ method: 'GET', path: '/v1/listings/change-sets/cs1' });
    expect(calls[5]).toMatchObject({
      method: 'POST',
      path: '/v1/listings/change-sets/cs1/revert',
      idempotencyKey: 'k2',
    });
  });

  it('is on the client as listingRevisions', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.listingRevisions).toBeInstanceOf(ListingRevisionsResource);
  });
});
