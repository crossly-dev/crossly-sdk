/**
 * inbox.reply() sends the wire's `body` (the route's ReplySchema); `message` stays a deprecated alias.
 * variationGroups.* paths are relative to a base that already ends in /api (no /api/api/v1).
 */
import { describe, expect, it, vi } from 'vitest';

import type { HttpClient } from '../client.js';
import { InboxResource, VariationGroupsResource, WebhooksResource } from '../index.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return { items: [] } as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('inbox.reply', () => {
  it('sends { body }', async () => {
    const { http, calls } = makeSpy();
    await new InboxResource(http).reply('c1', { body: 'Hi there' });
    expect(calls[0]).toMatchObject({ method: 'POST', path: '/v1/inbox/c1/reply', body: { body: 'Hi there' } });
  });

  it('maps the deprecated { message } to body', async () => {
    const { http, calls } = makeSpy();
    await new InboxResource(http).reply('c1', { message: 'Old spelling' });
    expect(calls[0]!.body).toEqual({ body: 'Old spelling' });
  });
});

describe('variationGroups paths', () => {
  it('never doubles the /api prefix', async () => {
    const { http, calls } = makeSpy();
    const r = new VariationGroupsResource(http);
    await r.list();
    await r.get('g1');
    await r.forListing('l1');
    await r.publishPlan('g1', ['ebay']);
    await r.update('g1', { title: 'T' });
    await r.publish('g1', ['ebay']);
    await r.dissolve('g1');
    for (const c of calls) expect(c.path).toMatch(/^\/v1\//);
    expect(calls[0]!.path).toBe('/v1/variation-groups');
  });
});

describe('webhooks.test', () => {
  it('forwards event', async () => {
    const { http, calls } = makeSpy();
    await new WebhooksResource(http).test('w1', { event: 'order.created' });
    expect(calls[0]).toMatchObject({ path: '/v1/webhooks/w1/test', body: { event: 'order.created' } });
  });
});
