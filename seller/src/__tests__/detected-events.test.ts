import { describe, expect, it, vi } from 'vitest';

import type { HttpClient } from '../client.js';
import { createClient, DetectedEventsResource } from '../index.js';

function makeSpy(reply: unknown = {}) {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return reply;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('DetectedEventsResource', () => {
  it('hits the /v1/detected-events routes', async () => {
    const { http, calls } = makeSpy();
    const r = new DetectedEventsResource(http);
    const rule = { name: 'r', filter: { kinds: ['sale'] }, then: [{ type: 'record_sale' }] };
    await r.listRules();
    await r.createRule(rule, { idempotencyKey: 'k1' });
    await r.updateRule('default:catch_all', rule);
    await r.deleteRule('default:catch_all');
    await r.reorderRules(['a', 'b']);
    await r.resetDefaults();
    await r.simulate({ kind: 'sale' });
    await r.listEvents({ kinds: 'sale', cursor: 'c' });
    await r.getEvent('e1');
    await r.confirmEvent('e1', { itemId: 'i1' });
    await r.undoEvent('e1', { idempotencyKey: 'k2' });
    await r.placeRule({ ...rule, id: 'tmp' }, ['tmp']);
    await r.simulateImpact([]);

    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/detected-events/rules',
      'POST /v1/detected-events/rules',
      'PUT /v1/detected-events/rules/default%3Acatch_all',
      'DELETE /v1/detected-events/rules/default%3Acatch_all',
      'POST /v1/detected-events/rules/reorder',
      'POST /v1/detected-events/rules/reset-defaults',
      'POST /v1/detected-events/simulate',
      'GET /v1/detected-events/events',
      'GET /v1/detected-events/events/e1',
      'POST /v1/detected-events/events/e1/confirm',
      'POST /v1/detected-events/events/e1/undo',
      'POST /v1/detected-events/rules/place',
      'POST /v1/detected-events/simulate/impact',
    ]);
    expect(calls[11]).toMatchObject({ body: { rule: { id: 'tmp' }, ids: ['tmp'] } });
    expect(calls[12]).toMatchObject({ body: { rules: [] } });
    expect(calls[1]).toMatchObject({ body: rule, idempotencyKey: 'k1' });
    expect(calls[4]).toMatchObject({ body: { ids: ['a', 'b'] } });
    expect(calls[5]).toMatchObject({ body: {} });
    expect(calls[6]).toMatchObject({ body: { event: { kind: 'sale' } } });
    expect(calls[7]).toMatchObject({ query: { kinds: 'sale', cursor: 'c' } });
    expect(calls[9]).toMatchObject({ body: { itemId: 'i1' } });
    expect(calls[10]).toMatchObject({ idempotencyKey: 'k2' });
  });

  it('hits the per-store DE routes with the store header', async () => {
    const { http, calls } = makeSpy();
    const r = new DetectedEventsResource(http);
    const store = { storefrontId: 's1' };
    await r.getRule('default.sale.linked', store);
    await r.listSituations();
    await r.overview(store);
    await r.getStartingPoint(store);
    await r.previewStartingPoint('hands_off', store);
    await r.applyStartingPoint('hands_on', { ...store, idempotencyKey: 'k3' });
    await r.dismissEvent('e1', 'not mine', store);
    await r.rejectEventMatch('e1', 'i1', store);
    await r.copyRuleToStores('default.sale.linked', { storefrontIds: ['s2'], overwrite: true }, store);
    await r.listEvents({ statuses: 'dismissed', itemId: 'i1', ruleId: 'default:sale.linked' });

    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/detected-events/rules/default.sale.linked',
      'GET /v1/detected-events/situations',
      'GET /v1/detected-events/overview',
      'GET /v1/detected-events/starting-point',
      'POST /v1/detected-events/starting-point/preview',
      'PUT /v1/detected-events/starting-point',
      'POST /v1/detected-events/events/e1/dismiss',
      'POST /v1/detected-events/events/e1/reject',
      'POST /v1/detected-events/rules/default.sale.linked/copy',
      'GET /v1/detected-events/events',
    ]);
    expect(calls[0]).toMatchObject({ storefrontId: 's1' });
    expect(calls[1]).not.toHaveProperty('storefrontId', 's1');
    expect(calls[4]).toMatchObject({ body: { startingPoint: 'hands_off' }, storefrontId: 's1' });
    expect(calls[5]).toMatchObject({ body: { startingPoint: 'hands_on' }, idempotencyKey: 'k3' });
    expect(calls[6]).toMatchObject({ body: { reason: 'not mine' } });
    expect(calls[7]).toMatchObject({ body: { itemId: 'i1' } });
    expect(calls[8]).toMatchObject({ body: { storefrontIds: ['s2'], overwrite: true } });
    expect(calls[9]).toMatchObject({ query: { statuses: 'dismissed', itemId: 'i1', ruleId: 'default:sale.linked' } });
  });

  it('is on the client', () => {
    expect(createClient({ pat: 'crossly_pat_x' }).detectedEvents).toBeInstanceOf(DetectedEventsResource);
  });
});
