import { describe, expect, it, vi } from 'vitest';
import { createClient, DelistOutcomesResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('DelistOutcomesResource', () => {
  it('maps list and retry onto their v1 routes', async () => {
    const { http, calls } = makeSpy();
    const r = new DelistOutcomesResource(http);
    await r.list();
    await r.list({ status: 'failed', limit: 10, from: '2026-11-01' });
    await r.retry('s 1', { platform: 'mercari' }, { idempotencyKey: 'k1' });

    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/listings/delist-outcomes' });
    expect(calls[0]!.query).toBeUndefined();
    expect(calls[1]).toMatchObject({ query: { status: 'failed', limit: '10', from: '2026-11-01' } });
    expect(calls[2]).toMatchObject({
      method: 'POST',
      path: '/v1/listings/delist-outcomes/s%201/retry',
      body: { platform: 'mercari' },
      idempotencyKey: 'k1',
    });
  });

  it('is on the client as delistOutcomes', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.delistOutcomes).toBeInstanceOf(DelistOutcomesResource);
  });
});
