import { describe, expect, it, vi } from 'vitest';
import {
  AppManagedResource,
  SequenceCounter,
  createClient,
  isDuplicateResult,
  isStaleResult,
  newEventId,
  verifyAppManagedWebhook,
  type InboundEventResult,
} from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => { calls.push(opts); return {} as unknown; });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('AppManagedResource', () => {
  it('route shapes', async () => {
    const { http, calls } = makeSpy();
    const r = new AppManagedResource(http);
    const req = { platform: 'ebay', externalId: '123' };
    await r.link(req, { idempotencyKey: 'k1' });
    await r.linkBulk([req]);
    await r.management('l 1');
    await r.unlink('l1', { idempotencyKey: 'k2' });
    await r.sendEvent('l1', { type: 'item.ended', eventId: 'e1', sequence: 1 });
    await r.sendEvents([{ type: 'item.ended', eventId: 'e2', sequence: 2, platform: 'ebay', externalId: '123' }]);
    await r.listCommands({ state: 'pending' });
    await r.ackCommand('c1');
    await r.completeCommand('c1', { newExternalId: '456' });
    await r.failCommand('c1', { reason: 'gone', permanent: true });

    expect(calls[0]).toMatchObject({ method: 'POST', path: '/v1/listings/link', body: req, idempotencyKey: 'k1' });
    expect(calls[1]).toMatchObject({ method: 'POST', path: '/v1/listings/link/bulk', body: { items: [req] } });
    expect(calls[2]).toMatchObject({ method: 'GET', path: '/v1/listings/l%201/management' });
    expect(calls[3]).toMatchObject({ method: 'POST', path: '/v1/listings/l1/unlink', idempotencyKey: 'k2' });
    expect(calls[4]).toMatchObject({ method: 'POST', path: '/v1/listings/l1/events' });
    expect(calls[5]).toMatchObject({ method: 'POST', path: '/v1/listings/events' });
    expect(calls[6]).toMatchObject({ method: 'GET', path: '/v1/listing-commands', query: { state: 'pending' } });
    expect(calls[7]).toMatchObject({ method: 'POST', path: '/v1/listing-commands/c1/ack' });
    expect(calls[8]).toMatchObject({ method: 'POST', path: '/v1/listing-commands/c1/complete', body: { newExternalId: '456' } });
    expect(calls[9]).toMatchObject({ method: 'POST', path: '/v1/listing-commands/c1/fail', body: { reason: 'gone', permanent: true } });
  });

  it('is attached to the client', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.appManaged).toBeInstanceOf(AppManagedResource);
  });

  it('stamps eventId and a strictly increasing per-listing sequence', () => {
    const { http } = makeSpy();
    const r = new AppManagedResource(http);
    const counter = new SequenceCounter(() => 1000);
    const a = r.stamp({ type: 'item.ended' }, 'l1', counter);
    const b = r.stamp({ type: 'item.ended' }, 'l1', counter);
    expect(a.eventId).toMatch(/^evt_/);
    expect(a.sequence).toBe(1000);
    expect(b.sequence).toBe(1001);
    expect(r.stamp({ type: 'item.ended', sequence: 5000, eventId: 'mine' }, 'l1', counter)).toMatchObject({ sequence: 5000, eventId: 'mine' });
    expect(counter.next('l1')).toBe(5001);
    expect(newEventId()).not.toBe(newEventId());
  });

  it('classifies results', () => {
    const base: InboundEventResult = { eventId: 'e', status: 'applied', listingId: 'l' };
    expect(isDuplicateResult({ ...base, status: 'duplicate' })).toBe(true);
    expect(isStaleResult({ ...base, status: 'stale' })).toBe(true);
    expect(isStaleResult(base)).toBe(false);
  });
});

describe('verifyAppManagedWebhook', () => {
  async function sign(body: string, secret: string, t: number) {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${t}.${body}`));
    const hex = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, '0')).join('');
    return `t=${t},v1=${hex}`;
  }

  it('verifies and narrows a listing event, rejects other events', async () => {
    const now = 1_700_000_000;
    const good = JSON.stringify({ id: 'd1', type: 'listing.delist_requested', created: 'x', data: { command: { id: 'c1' }, at: 'x' } });
    const evt = await verifyAppManagedWebhook(good, await sign(good, 's', now), 's', { nowSeconds: now });
    expect(evt.type).toBe('listing.delist_requested');

    const other = JSON.stringify({ id: 'd2', type: 'sale.detected', created: 'x', data: {} });
    await expect(verifyAppManagedWebhook(other, await sign(other, 's', now), 's', { nowSeconds: now })).rejects.toThrow(TypeError);
    await expect(verifyAppManagedWebhook(good, await sign(good, 'wrong', now), 's', { nowSeconds: now })).rejects.toThrow();
  });
});

describe('order relay', () => {
  it('order events, order command poll and refund completion route shapes', async () => {
    const { http, calls } = makeSpy();
    const r = new AppManagedResource(http);
    await r.sendOrderEvents([{ type: 'order.shipped', eventId: 'e1', platform: 'ebay', platformOrderId: 'o1', tracking: { number: '9400', carrier: 'USPS' } }], { idempotencyKey: 'k' });
    await r.listOrderCommands({ state: 'pending' });
    await r.completeRefund('c9', { platformRefundId: 'r1', amount: 12.5 });
    expect(calls[0]).toMatchObject({ method: 'POST', path: '/v1/orders/events', idempotencyKey: 'k' });
    expect((calls[0]!.body as { events: unknown[] }).events).toHaveLength(1);
    expect(calls[1]).toMatchObject({ method: 'GET', path: '/v1/listing-commands' });
    expect((calls[1]!.query as { type: string }).type).toBe('submit_tracking,remove_tracking,cancel_order,refund_order,message_buyer');
    expect(calls[2]).toMatchObject({ method: 'POST', path: '/v1/listing-commands/c9/complete', body: { platformRefundId: 'r1', amount: 12.5 } });
  });
});
