/**
 * PriceHistoryResource: route shapes (api-v1 routes/v1/read/price-history.ts, write/price-history.ts).
 */
import { describe, expect, it, vi } from 'vitest';

import type { HttpClient } from '../client.js';
import { createClient, PriceHistoryResource } from '../index.js';

function makeSpy() {
  const calls: Array<{
    method: string;
    path: string;
    body?: unknown;
    query?: Record<string, unknown>;
    idempotencyKey?: string;
  }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('PriceHistoryResource', () => {
  it('is reachable as crossly.priceHistory', () => {
    expect(createClient({ pat: 'crossly_pat_test', fetch: vi.fn() }).priceHistory).toBeInstanceOf(PriceHistoryResource);
  });

  it('maps every verb', async () => {
    const { http, calls } = makeSpy();
    const r = new PriceHistoryResource(http);
    await r.get({ key: 'gtin:1', days: 30, include: ['sources', 'reseller'] });
    await r.listWatches({ sort: 'drop' });
    await r.addWatch({ key: 'gtin:1', targetPriceCents: 1999 }, { idempotencyKey: 'k1' });
    await r.updateWatch('w 1', { note: null });
    await r.removeWatch('w1');
    await r.listRules('w1');
    await r.createRule('w1', { kind: 'drop_pct', thresholdPct: 0.1 });
    await r.updateRule('r1', { active: false });
    await r.deleteRule('r1');
    await r.listMatches({ limit: 5 });
    await r.decideMatch('m1', 'confirm');
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/price-history',
      'GET /v1/price-watches',
      'POST /v1/price-watches',
      'PATCH /v1/price-watches/w%201',
      'DELETE /v1/price-watches/w1',
      'GET /v1/price-watches/w1/rules',
      'POST /v1/price-watches/w1/rules',
      'PATCH /v1/price-alert-rules/r1',
      'DELETE /v1/price-alert-rules/r1',
      'GET /v1/price-matches',
      'POST /v1/price-matches/m1',
    ]);
    expect(calls[0]!.query).toEqual({ key: 'gtin:1', days: 30, include: 'sources,reseller' });
    expect(calls[2]).toMatchObject({ body: { key: 'gtin:1', targetPriceCents: 1999 }, idempotencyKey: 'k1' });
    expect(calls[10]!.body).toEqual({ decision: 'confirm' });
  });
});
