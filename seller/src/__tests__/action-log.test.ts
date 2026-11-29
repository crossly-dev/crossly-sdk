import { describe, expect, it, vi } from 'vitest';

import type { HttpClient } from '../client.js';
import { ActionLogResource } from '../index.js';

function makeSpy(replies: unknown[] = []) {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: Record<string, unknown> }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return replies.length ? replies.shift() : {};
  });
  return { http: { request } as unknown as HttpClient, calls };
}

const page = (ids: string[], nextCursor: string | null) => ({
  data: ids.map((id) => ({ id, view: { title: `t-${id}` } })),
  pagination: { limit: 2, total: 3, totalExact: true, nextCursor },
  meta: { hotFrom: null, removedActors: [] },
});

describe('ActionLogResource', () => {
  it('hits every /v1/action-log route', async () => {
    const { http, calls } = makeSpy();
    const r = new ActionLogResource(http);
    await r.list({ area: 'listings', actorUserId: 'u2', cursor: 'c1', at: '2026-11-01T00:00:00Z' });
    await r.facets();
    await r.histogram({ platform: 'ebay' });
    await r.get('e/1');
    await r.calls('e1');
    await r.createExport({ format: 'csv', filters: { status: 'failure' } });
    await r.getExport('x1');
    await r.downloadExport('x1');
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/action-log',
      'GET /v1/action-log/facets',
      'GET /v1/action-log/histogram',
      'GET /v1/action-log/e%2F1',
      'GET /v1/action-log/e1/calls',
      'POST /v1/action-log/exports',
      'GET /v1/action-log/exports/x1',
      'GET /v1/action-log/exports/x1/download',
    ]);
    expect(calls[0]!.query).toEqual({ area: 'listings', actorUserId: 'u2', cursor: 'c1', at: '2026-11-01T00:00:00Z' });
    expect(calls[2]!.query).toEqual({ platform: 'ebay' });
    expect(calls[5]!.body).toEqual({ format: 'csv', filters: { status: 'failure' } });
  });

  it('translateSearch posts the question and list takes the returned q', async () => {
    const { http, calls } = makeSpy([
      { q: 'action:listing.delist outcome:failure', explanation: 'x', assumptions: [], error: null },
    ]);
    const r = new ActionLogResource(http);
    const t = await r.translateSearch('failed delists');
    await r.list({ q: t.q ?? undefined });
    expect(calls[0]).toMatchObject({
      method: 'POST',
      path: '/v1/action-log/search/translate',
      body: { text: 'failed delists' },
    });
    expect(calls[1]!.query).toEqual({ q: 'action:listing.delist outcome:failure' });
  });

  it('iterate follows nextCursor and stops at max', async () => {
    const { http, calls } = makeSpy([page(['a', 'b'], 'c2'), page(['c'], null)]);
    const r = new ActionLogResource(http);
    const ids: string[] = [];
    for await (const e of r.iterate({ status: 'failure' })) ids.push(e.id);
    expect(ids).toEqual(['a', 'b', 'c']);
    expect(calls.map((c) => c.query)).toEqual([{ status: 'failure' }, { status: 'failure', cursor: 'c2' }]);

    const capped = makeSpy([page(['a', 'b'], 'c2'), page(['c'], null)]);
    const few: string[] = [];
    for await (const e of new ActionLogResource(capped.http).iterate({}, 1)) few.push(e.id);
    expect(few).toEqual(['a']);
    expect(capped.calls).toHaveLength(1);
  });
});
