import { describe, expect, it, vi } from 'vitest';
import { createClient, FieldRulesResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => { calls.push(opts); return {} as unknown; });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('FieldRulesResource', () => {
  it('route shapes', async () => {
    const { http, calls } = makeSpy();
    const r = new FieldRulesResource(http);
    await r.list({ platform: 'ebay' });
    await r.get('id1');
    await r.create({ platform: 'ebay', name: 'n', target: 'title', actions: [{ type: 'set', value: 'x' }] }, { idempotencyKey: 'i1' });
    await r.update('id1', { name: 'n2' }, { idempotencyKey: 'i2' });
    await r.reorder([{ id: 'id1', position: 0 }], { idempotencyKey: 'i3' });
    await r.delete('id1', { idempotencyKey: 'i4' });
    await r.preview({ platform: 'ebay', sample: { title: 'x' } });

    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/field-rules', query: { platform: 'ebay' } });
    expect(calls[1]).toMatchObject({ method: 'GET', path: '/v1/field-rules/id1' });
    expect(calls[2]).toMatchObject({ method: 'POST', path: '/v1/field-rules', idempotencyKey: 'i1' });
    expect(calls[3]).toMatchObject({ method: 'PATCH', path: '/v1/field-rules/id1', idempotencyKey: 'i2' });
    expect(calls[4]).toMatchObject({ method: 'POST', path: '/v1/field-rules/reorder', idempotencyKey: 'i3' });
    expect(calls[5]).toMatchObject({ method: 'DELETE', path: '/v1/field-rules/id1', idempotencyKey: 'i4' });
    expect(calls[6]).toMatchObject({ method: 'POST', path: '/v1/field-rules/preview' });
  });

  it('is attached to the client', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.fieldRules).toBeInstanceOf(FieldRulesResource);
  });
});
