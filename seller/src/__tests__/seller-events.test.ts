/**
 * SellerEventsResource + buyer.events — route shapes.
 */
import { describe, expect, it, vi } from 'vitest';
import { createClient, SellerEventsResource } from '../index.js';
import { BuyerResource } from '../resources/buyer.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('SellerEventsResource', () => {
  it('maps every verb', async () => {
    const { http, calls } = makeSpy();
    const r = new SellerEventsResource(http);
    await r.list();
    await r.create({ kind: 'launch', title: 'Fall drop', startsAt: '2026-11-01T18:00:00Z', publish: true }, { idempotencyKey: 'k1' });
    await r.get('e 1');
    await r.update('e1', { capacity: 40 });
    await r.cancel('e1');
    await r.publish('e1');
    await r.attendees('e1');
    await r.analytics('e1');
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/events',
      'POST /v1/events',
      'GET /v1/events/e%201',
      'PATCH /v1/events/e1',
      'DELETE /v1/events/e1',
      'POST /v1/events/e1/publish',
      'GET /v1/events/e1/attendees',
      'GET /v1/events/e1/analytics',
    ]);
    expect(calls[1]).toMatchObject({ body: { kind: 'launch', publish: true }, idempotencyKey: 'k1' });
    expect(calls[3]).toMatchObject({ body: { capacity: 40 } });
  });

  it('is attached to the client', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.sellerEvents).toBeInstanceOf(SellerEventsResource);
  });
});

describe('buyer.events', () => {
  it('list / get / rsvp / cancelRsvp', async () => {
    const { http, calls } = makeSpy();
    const buyer = new BuyerResource(http);
    await buyer.events.list();
    await buyer.events.get('fall-drop-ab12');
    await buyer.events.rsvp('fall-drop-ab12', 'interested');
    await buyer.events.cancelRsvp('fall-drop-ab12');
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/buyer/events',
      'GET /v1/buyer/events/fall-drop-ab12',
      'POST /v1/buyer/events/fall-drop-ab12/rsvp',
      'DELETE /v1/buyer/events/fall-drop-ab12/rsvp',
    ]);
    expect(calls[2]).toMatchObject({ body: { status: 'interested' } });
  });
});
