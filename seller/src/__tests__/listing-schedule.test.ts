import { describe, expect, it, vi } from 'vitest';
import { createClient, ListingScheduleResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

const ID = '11111111-1111-4111-8111-111111111111';

describe('ListingScheduleResource', () => {
  it('maps list, schedule and unschedule onto their v1 routes', async () => {
    const { http, calls } = makeSpy();
    const r = new ListingScheduleResource(http);
    await r.list();
    await r.list({ from: '2026-12-01T00:00:00Z', verb: 'delist' });
    await r.schedule({ ids: [ID], mode: 'drip', perDay: 10, startAt: '2026-12-01T09:00:00Z' }, { idempotencyKey: 'k1' });
    await r.unschedule(ID, { verb: 'publish' });

    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/listings/scheduled' });
    expect(calls[0]!.query).toBeUndefined();
    expect(calls[1]).toMatchObject({ query: { from: '2026-12-01T00:00:00Z', verb: 'delist' } });
    expect(calls[2]).toMatchObject({
      method: 'POST',
      path: '/v1/listings/schedule',
      body: { ids: [ID], mode: 'drip', perDay: 10 },
      idempotencyKey: 'k1',
    });
    expect(calls[3]).toMatchObject({ method: 'POST', path: `/v1/listings/${ID}/unschedule`, body: { verb: 'publish' } });
  });

  it('is on the client', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.listingSchedule).toBeInstanceOf(ListingScheduleResource);
  });
});
