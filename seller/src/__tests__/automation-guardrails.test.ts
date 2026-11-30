import { describe, expect, it, vi } from 'vitest';
import { AutomationGuardrailsResource, createClient } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => { calls.push(opts); return {} as unknown; });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('AutomationGuardrailsResource', () => {
  it('maps each method onto its v1 route', async () => {
    const { http, calls } = makeSpy();
    const r = new AutomationGuardrailsResource(http);
    await r.get();
    await r.usage();
    await r.update({ platformCaps: { poshmark: { shares: 6000 } } }, { idempotencyKey: 'k1' });
    await r.pause({ until: '2026-12-01T00:00:00Z' });
    await r.resume();

    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/automation/guardrails' });
    expect(calls[1]).toMatchObject({ method: 'GET', path: '/v1/automation/guardrails/usage' });
    expect(calls[2]).toMatchObject({
      method: 'PUT',
      path: '/v1/automation/guardrails',
      body: { platformCaps: { poshmark: { shares: 6000 } } },
      idempotencyKey: 'k1',
    });
    expect(calls[3]).toMatchObject({ method: 'POST', path: '/v1/automation/pause', body: { until: '2026-12-01T00:00:00Z' } });
    expect(calls[4]).toMatchObject({ method: 'POST', path: '/v1/automation/resume' });
  });

  it('is on the client as automationGuardrails', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.automationGuardrails).toBeInstanceOf(AutomationGuardrailsResource);
  });
});
