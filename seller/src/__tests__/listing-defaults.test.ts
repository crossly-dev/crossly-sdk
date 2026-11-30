import { describe, expect, it, vi } from 'vitest';
import { createClient, ListingDefaultsResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('ListingDefaultsResource', () => {
  it('maps get and update onto /v1/listing-defaults', async () => {
    const { http, calls } = makeSpy();
    const r = new ListingDefaultsResource(http);
    await r.get();
    await r.update({ ai: { tone: 'friendly' }, descriptionFooter: 'Ships next day' }, { idempotencyKey: 'k1' });

    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/listing-defaults' });
    expect(calls[1]).toMatchObject({
      method: 'PUT',
      path: '/v1/listing-defaults',
      body: { ai: { tone: 'friendly' }, descriptionFooter: 'Ships next day' },
      idempotencyKey: 'k1',
    });
  });

  it('is on the client as listingDefaults', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.listingDefaults).toBeInstanceOf(ListingDefaultsResource);
  });
});
