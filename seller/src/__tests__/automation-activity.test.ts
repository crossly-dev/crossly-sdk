import { describe, expect, it, vi } from 'vitest';
import { AutomationActivityResource, createClient } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; query?: Record<string, string> }> = [];
  const request = vi.fn(async (opts) => { calls.push(opts); return {} as unknown; });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('AutomationActivityResource', () => {
  it('maps each method onto its v1 route, dropping unset options', async () => {
    const { http, calls } = makeSpy();
    const r = new AutomationActivityResource(http);
    await r.overview();
    await r.overview({ range: '7d' });
    await r.events({ view: 'shares', platform: 'poshmark', status: undefined, page: 2, limit: 50 });
    await r.outcomes({ range: '30d' });

    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/automation/activity', query: undefined });
    expect(calls[1]).toMatchObject({ method: 'GET', path: '/v1/automation/activity', query: { range: '7d' } });
    expect(calls[2]).toMatchObject({
      method: 'GET',
      path: '/v1/automation/activity/events',
      query: { view: 'shares', platform: 'poshmark', page: '2', limit: '50' },
    });
    expect(calls[3]).toMatchObject({ method: 'GET', path: '/v1/automation/activity/outcomes', query: { range: '30d' } });
  });

  it('is on the client as automationActivity', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.automationActivity).toBeInstanceOf(AutomationActivityResource);
  });
});
