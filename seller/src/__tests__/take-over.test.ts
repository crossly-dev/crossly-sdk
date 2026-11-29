import { describe, expect, it, vi } from 'vitest';
import { AppManagedResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy(reply: unknown = {}) {
  const calls: Array<{ method: string; path: string; body?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return reply;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('AppManagedResource take over / reclone', () => {
  it('route shapes', async () => {
    const { http, calls } = makeSpy();
    const r = new AppManagedResource(http);
    await r.takeOver('l1', 'ebay', { mode: 'full', confirm: true }, { idempotencyKey: 'k1' });
    await r.takeOverOrder('o1');
    await r.reclone('l1', 'ebay', { consent: true });
    await r.recloneSellerEnded('l1', 'ebay');
    await r.cancelReclone('l1', 'ebay');

    expect(calls[0]).toMatchObject({ method: 'POST', path: '/v1/listings/l1/platforms/ebay/take-over', body: { mode: 'full', confirm: true }, idempotencyKey: 'k1' });
    expect(calls[1]).toMatchObject({ method: 'POST', path: '/v1/orders/o1/take-over', body: {} });
    expect(calls[2]).toMatchObject({ method: 'POST', path: '/v1/listings/l1/platforms/ebay/reclone', body: { consent: true } });
    expect(calls[3]).toMatchObject({ method: 'POST', path: '/v1/listings/l1/platforms/ebay/reclone/seller-ended' });
    expect(calls[4]).toMatchObject({ method: 'POST', path: '/v1/listings/l1/platforms/ebay/reclone/cancel' });
  });

  it('getReclone unwraps the envelope', async () => {
    const { http } = makeSpy({ data: null });
    expect(await new AppManagedResource(http).getReclone('l1', 'ebay')).toBeNull();
  });
});
