/**
 * ProductFeedsResource: route shapes (api-v1 routes/v1/write/product-feeds*.ts, spec CN4) — every verb, per store.
 */
import { describe, expect, it, vi } from 'vitest';

import type { HttpClient } from '../client.js';
import { ProductFeedsResource } from '../index.js';

function makeSpy() {
  const calls: Array<Record<string, unknown>> = [];
  const request = vi.fn(async (opts: Record<string, unknown>) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('ProductFeedsResource', () => {
  it('maps every verb to its v1 route, carrying the store', async () => {
    const { http, calls } = makeSpy();
    const f = new ProductFeedsResource(http);
    const s = { storefrontId: 'store-b' };
    await f.list(s);
    await f.get('f1', s);
    await f.report('f1', s);
    await f.issues('f1', { code: 'missing_gtin', severity: 'error', after: 'l1', limit: 10 }, s);
    await f.preview('f1', { format: 'json' }, s);
    await f.fetches('f1', { before: '2026-11-01T00:00:00Z' }, s);
    await f.create({ channel: 'pinterest' }, s);
    await f.update('f1', { enabled: false }, s);
    await f.rotate('f1', { ...s, graceHours: 24 });
    await f.revokePrevious('f1', s);
    await f.refresh('f1', s);
    await f.copy('f1', ['store-c'], s);
    await f.overrides('f1', s);
    await f.setOverride('f1', 'l1', { gtin: '0123456789012' }, s);
    await f.deleteOverride('f1', 'l1', s);
    await f.delete('f1', s);

    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/product-feeds',
      'GET /v1/product-feeds/f1',
      'GET /v1/product-feeds/f1/report',
      'GET /v1/product-feeds/f1/issues',
      'GET /v1/product-feeds/f1/preview',
      'GET /v1/product-feeds/f1/fetches',
      'POST /v1/product-feeds',
      'PATCH /v1/product-feeds/f1',
      'POST /v1/product-feeds/f1/rotate',
      'POST /v1/product-feeds/f1/revoke-previous',
      'POST /v1/product-feeds/f1/refresh',
      'POST /v1/product-feeds/f1/copy',
      'GET /v1/product-feeds/f1/items',
      'PUT /v1/product-feeds/f1/items/l1',
      'DELETE /v1/product-feeds/f1/items/l1',
      'DELETE /v1/product-feeds/f1',
    ]);
    expect(calls.every((c) => c.storefrontId === 'store-b')).toBe(true);
    expect(calls[3]?.query).toEqual({ code: 'missing_gtin', severity: 'error', after: 'l1', limit: 10 });
    expect(calls[8]?.body).toEqual({ graceHours: 24 });
    expect(calls[11]?.body).toEqual({ storefrontIds: ['store-c'] });
  });

  it('rotates with the feed’s own grace window when none is given', async () => {
    const { http, calls } = makeSpy();
    await new ProductFeedsResource(http).rotate('f1');
    expect(calls[0]?.body).toEqual({});
  });
});
