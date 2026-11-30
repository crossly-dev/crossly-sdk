import { describe, expect, it, vi } from 'vitest';
import { ListingsResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('ListingsResource duplicate', () => {
  it('posts one listing to its duplicate route', async () => {
    const { http, calls } = makeSpy();
    await new ListingsResource(http).duplicate('l 1', { count: 3, keepPhotos: false }, { idempotencyKey: 'k1' });
    expect(calls[0]).toMatchObject({
      method: 'POST',
      path: '/v1/listings/l%201/duplicate',
      body: { count: 3, keepPhotos: false },
      idempotencyKey: 'k1',
    });
  });

  it('defaults to an empty body (one draft, every default)', async () => {
    const { http, calls } = makeSpy();
    await new ListingsResource(http).duplicate('l1');
    expect(calls[0]).toMatchObject({ method: 'POST', path: '/v1/listings/l1/duplicate', body: {} });
  });

  it('posts a selection to bulk-duplicate', async () => {
    const { http, calls } = makeSpy();
    await new ListingsResource(http).bulkDuplicate({ ids: ['a', 'b'], inventory: 'none' }, { idempotencyKey: 'k2' });
    expect(calls[0]).toMatchObject({
      method: 'POST',
      path: '/v1/listings/bulk-duplicate',
      body: { ids: ['a', 'b'], inventory: 'none' },
      idempotencyKey: 'k2',
    });
  });
});
