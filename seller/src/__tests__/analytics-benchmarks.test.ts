/**
 * AnalyticsBenchmarksResource: route shapes (api routes/v1/read/analytics-depth/benchmarks.ts,
 * write/analytics-benchmarks.ts) and its place on AnalyticsResource.
 */
import { describe, expect, it, vi } from 'vitest';

import type { HttpClient } from '../client.js';
import { AnalyticsBenchmarksResource, AnalyticsResource } from '../index.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('AnalyticsBenchmarksResource', () => {
  it('maps reads and the sharing toggle to their /v1 routes', async () => {
    const { http, calls } = makeSpy();
    const b = new AnalyticsBenchmarksResource(http);
    await b.get();
    await b.sharing();
    await b.setSharing(false, { idempotencyKey: 'k1' });
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/analytics/benchmarks',
      'GET /v1/analytics/benchmarks/sharing',
      'PUT /v1/analytics/benchmarks/sharing',
    ]);
    expect(calls[2]).toMatchObject({ body: { sharing: false }, idempotencyKey: 'k1' });
  });

  it('hangs off analytics.benchmarks', () => {
    const { http } = makeSpy();
    expect(new AnalyticsResource(http).benchmarks).toBeInstanceOf(AnalyticsBenchmarksResource);
  });
});
