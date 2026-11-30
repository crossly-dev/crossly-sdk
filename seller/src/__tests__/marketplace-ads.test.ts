/**
 * MarketplaceAdsResource — route shapes for /v1/marketplace-ads (the cross-marketplace ads hub).
 */
import { describe, expect, it, vi } from 'vitest';

import type { HttpClient } from '../client.js';
import { createClient, MarketplaceAdsResource } from '../index.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string; storefrontId?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('MarketplaceAdsResource', () => {
  it('list, campaign, listings, candidates and enrol hit the v1 paths', async () => {
    const { http, calls } = makeSpy();
    const r = new MarketplaceAdsResource(http);
    await r.list({ platform: 'ebay', refresh: true });
    await r.campaign('ebay', 'c/1');
    await r.campaignListings('ebay', 'c1', { page: 2 });
    await r.candidates('ebay', 'c1', { q: 'jacket' });
    await r.enrol('ebay', 'c1', { add: ['p1'], dryRun: true });
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/marketplace-ads',
      'GET /v1/marketplace-ads/ebay/campaigns/c%2F1',
      'GET /v1/marketplace-ads/ebay/campaigns/c1/listings',
      'GET /v1/marketplace-ads/ebay/campaigns/c1/candidates',
      'POST /v1/marketplace-ads/ebay/campaigns/c1/enrol',
    ]);
    expect(calls[0]!.query).toEqual({ platform: 'ebay', refresh: 'true' });
    expect(calls[4]!.body).toEqual({ add: ['p1'], dryRun: true });
  });

  it('rules carry the store and the idempotency key', async () => {
    const { http, calls } = makeSpy();
    const r = new MarketplaceAdsResource(http);
    await r.createRule({ name: 'R', platform: 'ebay', campaignId: 'c1' }, { idempotencyKey: 'k', storefrontId: 's1' });
    await r.updateRule('r1', { enabled: false });
    await r.runRule('r1', { dryRun: true });
    await r.deleteRule('r1', { storefrontId: 's1' });
    await r.listRules();
    await r.getRule('r1');
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'POST /v1/marketplace-ads/rules',
      'PATCH /v1/marketplace-ads/rules/r1',
      'POST /v1/marketplace-ads/rules/r1/run',
      'DELETE /v1/marketplace-ads/rules/r1',
      'GET /v1/marketplace-ads/rules',
      'GET /v1/marketplace-ads/rules/r1',
    ]);
    expect(calls[0]).toMatchObject({ idempotencyKey: 'k', storefrontId: 's1' });
    expect(calls[3]!.storefrontId).toBe('s1');
  });

  it('is on the client', () => {
    expect(createClient({ pat: 'crossly_pat_test', fetch: vi.fn() }).marketplaceAds).toBeInstanceOf(MarketplaceAdsResource);
  });
});
