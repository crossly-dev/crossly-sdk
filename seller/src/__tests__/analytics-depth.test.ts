/**
 * AnalyticsResource (overhaul pages) + AnalyticsExperimentsResource: route shapes and query encoding
 * (api routes/v1/read/analytics-depth.ts, write/analytics-experiments.ts).
 */
import { describe, expect, it, vi } from 'vitest';

import type { HttpClient } from '../client.js';
import { AnalyticsExperimentsResource, AnalyticsResource } from '../index.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: Record<string, unknown>; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('AnalyticsResource pages', () => {
  it('maps every page to its /v1 route', async () => {
    const { http, calls } = makeSpy();
    const a = new AnalyticsResource(http);
    await a.overview({ range: '90d' });
    await a.performance({ status: 'unsold', size: 100 });
    await a.item('L 1');
    await a.compare({ ids: ['L1', 'L2'] });
    await a.marketplaces();
    await a.marketplace('ebay');
    await a.segments({ dim: 'brand' });
    await a.segment('brand', "Levi's");
    await a.inventory({ maturity: 60 });
    await a.offers({ platform: 'ebay', platforms: ['ebay', 'poshmark'] });
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/analytics/overview',
      'GET /v1/analytics/performance',
      'GET /v1/analytics/items/L%201',
      'GET /v1/analytics/compare',
      'GET /v1/analytics/marketplaces',
      'GET /v1/analytics/marketplaces/ebay',
      'GET /v1/analytics/segments',
      `GET /v1/analytics/segments/brand/${encodeURIComponent("Levi's")}`,
      'GET /v1/analytics/inventory',
      'GET /v1/analytics/offers',
    ]);
    expect(calls[9]!.query).toEqual({ platform: 'ebay', platforms: 'ebay,poshmark' });
  });

  it('sends list params as ONE comma-separated value and drops empties', async () => {
    const { http, calls } = makeSpy();
    const a = new AnalyticsResource(http);
    await a.overview({ platforms: ['ebay', 'poshmark'], labels: 'thrift', brand: '', tz: 'America/Chicago' });
    await a.compare({ ids: ['L1', 'L2', 'L3'], align: 'calendar' });
    await a.marketplaces({ vs: ['ebay', 'mercari'] });
    expect(calls[0]!.query).toEqual({ platforms: 'ebay,poshmark', labels: 'thrift', tz: 'America/Chicago' });
    expect(calls[1]!.query).toEqual({ ids: 'L1,L2,L3', align: 'calendar' });
    expect(calls[2]!.query).toEqual({ vs: 'ebay,mercari' });
  });

  it('keeps the rolling-window methods on their routes', async () => {
    const { http, calls } = makeSpy();
    const a = new AnalyticsResource(http);
    await a.summary({ days: 7 });
    await a.byPlatform();
    await a.timeseries();
    await a.insightsByPlatform();
    expect(calls.map((c) => c.path)).toEqual([
      '/v1/analytics/summary',
      '/v1/analytics/by-platform',
      '/v1/analytics/timeseries',
      '/v1/insights/by-platform',
    ]);
  });
});

describe('analytics.experiments', () => {
  it('is composed on AnalyticsResource', () => {
    const { http } = makeSpy();
    expect(new AnalyticsResource(http).experiments).toBeInstanceOf(AnalyticsExperimentsResource);
  });

  it('maps every verb, with idempotency keys on writes', async () => {
    const { http, calls } = makeSpy();
    const e = new AnalyticsResource(http).experiments;
    await e.list({ status: 'running' });
    await e.get('e1');
    await e.create(
      { name: 'Cover', kind: 'split', field: 'photos', primaryMetric: 'favorite_rate', arms: [{ platformListingId: 'p1' }, { platformListingId: 'p2' }] },
      { idempotencyKey: 'c1' },
    );
    await e.update('e1', { notes: 'x' }, { idempotencyKey: 'u1' });
    await e.stop('e1', { idempotencyKey: 's1' });
    await e.declare('e1', { conclusion: 'winner', winnerArmId: 'a2' }, { idempotencyKey: 'd1' });
    await e.delete('e1', { idempotencyKey: 'x1' });
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/analytics/experiments',
      'GET /v1/analytics/experiments/e1',
      'POST /v1/analytics/experiments',
      'PATCH /v1/analytics/experiments/e1',
      'POST /v1/analytics/experiments/e1/stop',
      'POST /v1/analytics/experiments/e1/declare',
      'DELETE /v1/analytics/experiments/e1',
    ]);
    expect(calls.slice(2).map((c) => c.idempotencyKey)).toEqual(['c1', 'u1', 's1', 'd1', 'x1']);
    expect(calls[5]!.body).toEqual({ conclusion: 'winner', winnerArmId: 'a2' });
  });
});
