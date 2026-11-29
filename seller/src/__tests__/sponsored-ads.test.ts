/**
 * SponsoredAdsResource — route shapes for /v1/sponsored-ads.
 */
import { describe, expect, it, vi } from 'vitest';
import { createClient, SponsoredAdsResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('SponsoredAdsResource', () => {
  it('campaign reads and writes', async () => {
    const { http, calls } = makeSpy();
    const r = new SponsoredAdsResource(http);
    await r.listCampaigns({ from: '2026-10-01', to: '2026-10-12' });
    await r.createCampaign({ name: 'Fall', dailyBudgetCents: 500, defaultBidCents: 20, listings: [{ platformListingId: 'pl1' }] }, { idempotencyKey: 'k1' });
    await r.getCampaign('c 1');
    await r.updateCampaign('c1', { dailyBudgetCents: 900 });
    await r.pauseCampaign('c1');
    await r.resumeCampaign('c1');
    await r.setCampaignStatus('c1', 'ended');
    await r.duplicateCampaign('c1');
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/sponsored-ads/campaigns', query: { from: '2026-10-01', to: '2026-10-12' } });
    expect(calls[1]).toMatchObject({ method: 'POST', path: '/v1/sponsored-ads/campaigns', body: { name: 'Fall' }, idempotencyKey: 'k1' });
    expect(calls[2]).toMatchObject({ method: 'GET', path: '/v1/sponsored-ads/campaigns/c%201' });
    expect(calls[3]).toMatchObject({ method: 'PATCH', path: '/v1/sponsored-ads/campaigns/c1', body: { dailyBudgetCents: 900 } });
    expect(calls[4]).toMatchObject({ method: 'POST', path: '/v1/sponsored-ads/campaigns/c1/status', body: { status: 'paused' } });
    expect(calls[5]).toMatchObject({ body: { status: 'active' } });
    expect(calls[6]).toMatchObject({ body: { status: 'ended' } });
    expect(calls[7]).toMatchObject({ method: 'POST', path: '/v1/sponsored-ads/campaigns/c1/duplicate' });
  });

  it('reports, billing and boosts', async () => {
    const { http, calls } = makeSpy();
    const r = new SponsoredAdsResource(http);
    await r.report();
    await r.listings({ from: '2026-09-01' });
    await r.billing({ refresh: true });
    await r.listBoosts();
    await r.setBoosts(['a', 'b'], 500);
    await r.removeBoosts(['a']);
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/sponsored-ads/report' });
    expect(calls[1]).toMatchObject({ method: 'GET', path: '/v1/sponsored-ads/listings', query: { from: '2026-09-01' } });
    expect(calls[2]).toMatchObject({ method: 'GET', path: '/v1/sponsored-ads/billing', query: { refresh: 'true' } });
    expect(calls[3]).toMatchObject({ method: 'GET', path: '/v1/sponsored-ads/boosts' });
    expect(calls[4]).toMatchObject({ method: 'PUT', path: '/v1/sponsored-ads/boosts', body: { platformListingIds: ['a', 'b'], upliftBps: 500 } });
    expect(calls[5]).toMatchObject({ method: 'POST', path: '/v1/sponsored-ads/boosts/remove', body: { platformListingIds: ['a'] } });
  });

  it('is on the client', () => {
    const c = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(c.sponsoredAds).toBeInstanceOf(SponsoredAdsResource);
  });
  it('funds, billing history, statements, top-up links and quick settings', async () => {
    const { http, calls } = makeSpy();
    const r = new SponsoredAdsResource(http);
    await r.getFunds({ refresh: true });
    await r.billingHistory({ kind: 'topup', limit: 10 });
    await r.listStatements();
    await r.getStatement('2026-11');
    await r.createTopUpLink({ amountCents: 2500 }, { idempotencyKey: 't1' });
    await r.setAutoTopUp({ enabled: true, thresholdCents: 1000, amountCents: 2500 });
    await r.getSettings();
    await r.pauseAll();
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/sponsored-ads/funds', query: { refresh: 'true' } });
    expect(calls[1]).toMatchObject({ method: 'GET', path: '/v1/sponsored-ads/billing/history', query: { kind: 'topup', limit: 10 } });
    expect(calls[2]).toMatchObject({ method: 'GET', path: '/v1/sponsored-ads/billing/statements' });
    expect(calls[3]).toMatchObject({ method: 'GET', path: '/v1/sponsored-ads/billing/statements/2026-11' });
    expect(calls[4]).toMatchObject({ method: 'POST', path: '/v1/sponsored-ads/billing/topup-link', body: { amountCents: 2500 }, idempotencyKey: 't1' });
    expect(calls[5]).toMatchObject({ method: 'PUT', path: '/v1/sponsored-ads/billing/auto-topup', body: { enabled: true } });
    expect(calls[6]).toMatchObject({ method: 'GET', path: '/v1/sponsored-ads/settings' });
    expect(calls[7]).toMatchObject({ method: 'PATCH', path: '/v1/sponsored-ads/settings', body: { adsPaused: true } });
    expect(r.statementPdfPath('2026-11')).toBe('/v1/sponsored-ads/billing/statements/2026-11/pdf');
    expect(r.receiptPdfPath('t-1')).toBe('/v1/sponsored-ads/billing/topups/t-1/receipt');
  });
});
