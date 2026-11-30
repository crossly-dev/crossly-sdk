/**
 * StoreSetupResource: route shapes (api-v1 routes/v1/write/store-setup.ts).
 */
import { describe, expect, it, vi } from 'vitest';

import type { HttpClient } from '../client.js';
import { createClient, StoreSetupResource } from '../index.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('StoreSetupResource', () => {
  it('is reachable as crossly.storeSetup', () => {
    expect(createClient({ pat: 'crossly_pat_test', fetch: vi.fn() }).storeSetup).toBeInstanceOf(StoreSetupResource);
  });

  it('reads the checklist and dismisses a step', async () => {
    const { http, calls } = makeSpy();
    const r = new StoreSetupResource(http);
    await r.status();
    await r.dismiss('detected-events');
    expect(calls).toEqual([
      { method: 'GET', path: '/v1/setup/store' },
      { method: 'POST', path: '/v1/setup/store/detected-events/dismiss' },
    ]);
  });
});
