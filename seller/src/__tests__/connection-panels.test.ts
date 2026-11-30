import { describe, expect, it, vi } from 'vitest';
import { ConnectionPanelsResource, createClient } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('ConnectionPanelsResource', () => {
  it('route shapes', async () => {
    const { http, calls } = makeSpy();
    const r = new ConnectionPanelsResource(http);
    await r.get('a1', 'offer_defaults');
    await r.update('a1', 'offer_defaults', { acceptOffers: true, autoAcceptPercent: null }, { idempotencyKey: 'i1' });
    await r.runAction('c1', 'ebay_offers_and_policies', 'sync_business_policies', { idempotencyKey: 'i2' });
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/connections/a1/settings/offer_defaults' });
    expect(calls[1]).toMatchObject({
      method: 'PATCH',
      path: '/v1/connections/a1/settings/offer_defaults',
      body: { acceptOffers: true, autoAcceptPercent: null },
      idempotencyKey: 'i1',
    });
    expect(calls[2]).toMatchObject({
      method: 'POST',
      path: '/v1/connections/c1/settings/ebay_offers_and_policies/actions/sync_business_policies',
      idempotencyKey: 'i2',
    });
  });

  it('is on the client', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.connectionPanels).toBeInstanceOf(ConnectionPanelsResource);
  });
});
