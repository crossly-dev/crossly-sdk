/**
 * ListingAdsResource — route shapes for /v1/listing-ads (marketplace ads).
 */
import { describe, expect, it, vi } from 'vitest';

import type { HttpClient } from '../client.js';
import { createClient, ListingAdsResource } from '../index.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('ListingAdsResource', () => {
  it('registry, campaigns and listing ops hit the v1 paths', async () => {
    const { http, calls } = makeSpy();
    const r = new ListingAdsResource(http);
    await r.listPlatforms();
    await r.listCampaigns('ebay', { refresh: true });
    await r.createCampaign('ebay', { program: 'promoted_listing_rate', name: 'Spring', ratePct: 8 }, { idempotencyKey: 'k1' });
    await r.updateCampaign('ebay', 'c/1', { status: 'paused' });
    await r.addListings('ebay', 'c1', { platformListingIds: ['p1'], ratePct: 6 });
    await r.removeListings('ebay', 'c1', ['p1']);
    await r.setRate('ebay', 'p1', 9);
    await r.listingPromotions('L1');
    await r.bulkAdd({ platform: 'depop', campaignId: 'shop', listingIds: ['L1'] });
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/listing-ads/platforms',
      'GET /v1/listing-ads/ebay/campaigns',
      'POST /v1/listing-ads/ebay/campaigns',
      'PATCH /v1/listing-ads/ebay/campaigns/c%2F1',
      'POST /v1/listing-ads/ebay/campaigns/c1/listings',
      'POST /v1/listing-ads/ebay/campaigns/c1/listings/remove',
      'PUT /v1/listing-ads/ebay/listings/p1/rate',
      'GET /v1/listing-ads/listings/L1',
      'POST /v1/listing-ads/bulk-add',
    ]);
    expect(calls[1]!.query).toEqual({ refresh: 'true' });
    expect(calls[2]).toMatchObject({ idempotencyKey: 'k1', body: { fields: {}, program: 'promoted_listing_rate', name: 'Spring', ratePct: 8 } });
    expect(calls[5]!.body).toEqual({ platformListingIds: ['p1'] });
    expect(calls[6]!.body).toEqual({ ratePct: 9 });
  });

  it('is on the client as listingAds', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.listingAds).toBeInstanceOf(ListingAdsResource);
  });
});
