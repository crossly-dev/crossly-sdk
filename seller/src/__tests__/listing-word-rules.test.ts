import { describe, expect, it, vi } from 'vitest';
import { createClient, ListingWordRulesResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('ListingWordRulesResource', () => {
  it('maps list, create, update, delete and check onto /v1', async () => {
    const { http, calls } = makeSpy();
    const r = new ListingWordRulesResource(http);
    await r.list();
    await r.create({ pattern: 'replica', severity: 'block' }, { idempotencyKey: 'k1' });
    await r.update('default:fake', { enabled: false });
    await r.delete('3f0e4b1c-0000-0000-0000-000000000000');
    await r.check({ title: 'Replica watch', platforms: ['ebay'] });

    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/listing-word-rules' });
    expect(calls[1]).toMatchObject({
      method: 'POST',
      path: '/v1/listing-word-rules',
      body: { pattern: 'replica', severity: 'block' },
      idempotencyKey: 'k1',
    });
    expect(calls[2]).toMatchObject({ method: 'PATCH', path: '/v1/listing-word-rules/default%3Afake', body: { enabled: false } });
    expect(calls[3]).toMatchObject({ method: 'DELETE', path: '/v1/listing-word-rules/3f0e4b1c-0000-0000-0000-000000000000' });
    expect(calls[4]).toMatchObject({
      method: 'POST',
      path: '/v1/listings/word-check',
      body: { title: 'Replica watch', platforms: ['ebay'] },
    });
  });

  it('is on the client as listingWordRules', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.listingWordRules).toBeInstanceOf(ListingWordRulesResource);
  });
});
