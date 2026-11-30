import { describe, expect, it, vi } from 'vitest';
import { createClient, ReorderPointsResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; query?: unknown }> = [];
  const request = vi.fn(async (opts) => { calls.push(opts); return {} as unknown; });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('ReorderPointsResource', () => {
  it('maps list onto GET /v1/inventory/reorder', async () => {
    const { http, calls } = makeSpy();
    const r = new ReorderPointsResource(http);
    await r.list();
    await r.list({ limit: 25 });
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/inventory/reorder' });
    expect(calls[0]!.query).toBeUndefined();
    expect(calls[1]).toMatchObject({ query: { limit: '25' } });
  });

  it('is on the client as reorderPoints', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.reorderPoints).toBeInstanceOf(ReorderPointsResource);
  });
});
