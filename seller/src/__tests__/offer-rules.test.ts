import { describe, expect, it, vi } from 'vitest';
import { createClient, OfferRulesResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('OfferRulesResource', () => {
  it('maps each method onto its v1 route, url-encoding ids', async () => {
    const { http, calls } = makeSpy();
    const r = new OfferRulesResource(http);
    const config = { bands: [{ fromCents: 0, toCents: null, discountPercent: 10 }] };
    await r.list();
    await r.get('rs 1');
    await r.create({ platform: 'poshmark', config }, { idempotencyKey: 'idem-1' });
    await r.update('rs 1', { active: true });
    await r.delete('rs 1');
    await r.copy('rs 1', { platforms: ['mercari'], overwrite: true });
    await r.activity({ ruleSetId: 'rs 1', limit: 20 });
    await r.runNow({ confirm: true, conversationIds: ['c1'] }, { idempotencyKey: 'idem-2' });

    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/offer-rules' });
    expect(calls[1]).toMatchObject({ method: 'GET', path: '/v1/offer-rules/rs%201' });
    expect(calls[2]).toMatchObject({ method: 'POST', path: '/v1/offer-rules', body: { platform: 'poshmark', config }, idempotencyKey: 'idem-1' });
    expect(calls[3]).toMatchObject({ method: 'PATCH', path: '/v1/offer-rules/rs%201', body: { active: true } });
    expect(calls[4]).toMatchObject({ method: 'DELETE', path: '/v1/offer-rules/rs%201' });
    expect(calls[5]).toMatchObject({ method: 'POST', path: '/v1/offer-rules/rs%201/copy', body: { platforms: ['mercari'], overwrite: true } });
    expect(calls[6]).toMatchObject({ method: 'GET', path: '/v1/offer-rules/activity', query: { ruleSetId: 'rs 1', limit: 20 } });
    expect(calls[7]).toMatchObject({ method: 'POST', path: '/v1/offer-rules/run-now', body: { confirm: true, conversationIds: ['c1'] }, idempotencyKey: 'idem-2' });
  });

  it('is on the client as offerRules', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.offerRules).toBeInstanceOf(OfferRulesResource);
  });
});
