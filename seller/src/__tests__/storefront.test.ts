/**
 * StorefrontResource — route shapes for the storefront builder (design +
 * sections), and that the client exposes it.
 */
import { describe, expect, it, vi } from 'vitest';
import { createClient, StorefrontResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('StorefrontResource', () => {
  it('design + section route shapes', async () => {
    const { http, calls } = makeSpy();
    const r = new StorefrontResource(http);
    await r.get();
    await r.update({ theme: { primaryColor: '#112233', font: 'serif' }, published: false }, { idempotencyKey: 'k1' });
    await r.listSections();
    await r.createSection({ kind: 'faq', config: { items: [{ q: 'Ship?', a: 'Daily' }] } });
    await r.updateSection('sec 1', { visible: false });
    await r.deleteSection('sec 1');
    await r.reorderSections(['a', 'b']);

    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/storefront' });
    expect(calls[1]).toMatchObject({ method: 'PUT', path: '/v1/storefront', body: { published: false }, idempotencyKey: 'k1' });
    expect(calls[2]).toMatchObject({ method: 'GET', path: '/v1/storefront/sections' });
    expect(calls[3]).toMatchObject({ method: 'POST', path: '/v1/storefront/sections', body: { kind: 'faq' } });
    expect(calls[4]).toMatchObject({ method: 'PATCH', path: '/v1/storefront/sections/sec%201', body: { visible: false } });
    expect(calls[5]).toMatchObject({ method: 'DELETE', path: '/v1/storefront/sections/sec%201' });
    expect(calls[6]).toMatchObject({ method: 'PUT', path: '/v1/storefront/sections/reorder', body: { ids: ['a', 'b'] } });
  });

  it('is on the client', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.storefront).toBeInstanceOf(StorefrontResource);
  });
});
