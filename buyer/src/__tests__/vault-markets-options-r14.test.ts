/**
 * Round 14 options reads on `vaultMarkets`: GET only, literal paths, a buyer scope each.
 */
import { describe, expect, it, vi } from 'vitest';

import { BUYER_SCOPES, createBuyerClient, SCOPE_BY_METHOD } from '../index.js';

describe('vaultMarkets round 14 options reads', () => {
  it('are GETs on their buyer paths, each with a known scope', async () => {
    const calls: Array<{ url: string; init: RequestInit }> = [];
    const impl = vi.fn(async (url: URL | string, init: RequestInit) => {
      calls.push({ url: String(url), init });
      return new Response('{"data":[]}', { status: 200, headers: { 'content-type': 'application/json' } });
    }) as unknown as typeof fetch;
    const v = createBuyerClient({ token: 'eyJhbGciOiJFZERTQSJ9.eyJzY29wZSI6ImJ1eWVyOm9yZGVyczpyZWFkIn0.c2ln', fetch: impl }).vaultMarkets;
    await v.optionStrategies();
    await v.optionAnalytics('a:b', { expiry: '2026-11-20' });
    await v.optionRisk({ priceShift: 0.1 });
    await v.optionStrategyOrders({ status: 'all' });
    await v.optionNotices({ limit: 5 });
    expect(calls.map((c) => c.init.method)).toEqual(Array(5).fill('GET'));
    expect(calls.map((c) => new URL(c.url).pathname + new URL(c.url).search)).toEqual([
      '/api/v1/buyer/vault-markets/options/strategies',
      '/api/v1/buyer/vault-markets/options/analytics/a%3Ab?expiry=2026-11-20',
      '/api/v1/buyer/vault-markets/options/risk?priceShift=0.1',
      '/api/v1/buyer/vault-markets/options/combos?status=all',
      '/api/v1/buyer/vault-markets/options/notices?limit=5',
    ]);
    for (const m of ['optionStrategies', 'optionAnalytics', 'optionRisk', 'optionStrategyOrders', 'optionNotices'])
      expect(BUYER_SCOPES).toContain(SCOPE_BY_METHOD[`vaultMarkets.${m}`]);
  });
});
