import { describe, expect, expectTypeOf, it, vi } from 'vitest';

import type { HttpClient } from '../client.js';
import { createClient, type Glance, type GlanceOrder, GlanceResource } from '../index.js';

function spy(answer: unknown = {}) {
  const calls: Array<{ method: string; path: string; query?: unknown }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return answer;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('GlanceResource', () => {
  it('reads GET /v1/glance, with the order cap and the time zone when given', async () => {
    const { http, calls } = spy();
    const glance = new GlanceResource(http);
    await glance.get();
    await glance.get({ orders: 5, tz: 'America/New_York' });
    expect(calls).toEqual([
      { method: 'GET', path: '/v1/glance', query: {} },
      { method: 'GET', path: '/v1/glance', query: { orders: 5, tz: 'America/New_York' } },
    ]);
  });

  it('is on the client as crossly.glance, typed with nullable parts', () => {
    const crossly = createClient({ pat: 'crossly_pat_test_0123456789abcdef', fetch: vi.fn() });
    expect(crossly.glance).toBeInstanceOf(GlanceResource);
    expectTypeOf<Glance['orders']>().toEqualTypeOf<GlanceOrder[] | null>();
    expectTypeOf<Glance['toShip']>().toEqualTypeOf<number | null>();
  });
});
