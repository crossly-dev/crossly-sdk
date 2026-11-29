/**
 * SourceSyncResource route shapes — pinned to the server's /v1/source-sync
 * routes (routes/v1/{read,write}/source-sync.ts).
 */
import { describe, expect, it, vi } from 'vitest';
import { SourceSyncResource } from '../resources.js';
import type { HttpClient } from '../resources/_shared.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('SourceSyncResource', () => {
  it('list / events / update / syncNow route shapes', async () => {
    const { http, calls } = makeSpy();
    const r = new SourceSyncResource(http);
    await r.list();
    await r.events({ platform: 'shopify', limit: 20 });
    await r.update('shopify', { enabled: true, sourceOwnedFields: ['title', 'quantity'], autoExportPlatforms: ['ebay'] }, { idempotencyKey: 'k1' });
    await r.syncNow('woocommerce');
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/source-sync' });
    expect(calls[1]).toMatchObject({ method: 'GET', path: '/v1/source-sync/events', query: { platform: 'shopify', limit: 20 } });
    expect(calls[2]).toMatchObject({
      method: 'PATCH',
      path: '/v1/source-sync/shopify',
      body: { enabled: true, sourceOwnedFields: ['title', 'quantity'], autoExportPlatforms: ['ebay'] },
      idempotencyKey: 'k1',
    });
    expect(calls[3]).toMatchObject({ method: 'POST', path: '/v1/source-sync/woocommerce/sync' });
  });
});
