/**
 * CreatorStudioResource — route shapes for the Creator Studio reads, and that
 * the client exposes it. Nothing here writes: every call is a GET.
 */
import { describe, expect, it, vi } from 'vitest';
import { createClient, CreatorStudioResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; query?: Record<string, unknown> }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('CreatorStudioResource', () => {
  it('reads overview, items, earnings, reconcile, export and reviews', async () => {
    const { http, calls } = makeSpy();
    const r = new CreatorStudioResource(http);
    await r.overview();
    await r.items({ kind: 'card_game', status: 'live' });
    await r.earnings({ rail: 'cash', from: '2026-10-01T00:00:00Z', limit: 20 });
    await r.reconcile();
    await r.exportCsv({ rail: 'cosm' });
    await r.reviews({ state: 'rejected' });

    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/creator/overview' });
    expect(calls[1]).toMatchObject({ method: 'GET', path: '/v1/creator/items', query: { kind: 'card_game', status: 'live' } });
    expect(calls[2]).toMatchObject({ method: 'GET', path: '/v1/creator/earnings', query: { rail: 'cash', from: '2026-10-01T00:00:00Z', limit: 20 } });
    expect(calls[3]).toMatchObject({ method: 'GET', path: '/v1/creator/earnings/reconcile' });
    expect(calls[4]).toMatchObject({ method: 'GET', path: '/v1/creator/earnings/export', query: { rail: 'cosm', format: 'csv' } });
    expect(calls[5]).toMatchObject({ method: 'GET', path: '/v1/creator/reviews', query: { state: 'rejected' } });
    expect(calls).toHaveLength(6);
    // The uploads library is gone (R-studio-10): no method lists every upload.
    expect('assets' in r).toBe(false);
    expect(calls.every((c) => c.method === 'GET')).toBe(true);
  });

  it('reads the earnings trend with the group and game filters', async () => {
    const { http, calls } = makeSpy();
    await new CreatorStudioResource(http).earningsTrend({ bucket: 'week', group: 'carnival', gameId: 'g1' });
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/creator/earnings/trend', query: { bucket: 'week', group: 'carnival', gameId: 'g1' } });
  });

  it('is on the client', () => {
    const c = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(c.creatorStudio).toBeInstanceOf(CreatorStudioResource);
  });
});
