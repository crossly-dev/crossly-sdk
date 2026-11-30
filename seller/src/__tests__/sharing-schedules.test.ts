import { describe, expect, it, vi } from 'vitest';
import { createClient, SharingSchedulesResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => { calls.push(opts); return {} as unknown; });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('SharingSchedulesResource', () => {
  it('maps each method onto its v1 route', async () => {
    const { http, calls } = makeSpy();
    const r = new SharingSchedulesResource(http);
    await r.options();
    await r.list();
    await r.get('s1');
    await r.create({ platform: 'poshmark', roundsPerDay: 3 }, { idempotencyKey: 'k1' });
    await r.update('s1', { enabled: false });
    await r.delete('s1');
    await r.runNow('s1');

    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/automation/sharing-schedules/options' });
    expect(calls[1]).toMatchObject({ method: 'GET', path: '/v1/automation/sharing-schedules' });
    expect(calls[2]).toMatchObject({ method: 'GET', path: '/v1/automation/sharing-schedules/s1' });
    expect(calls[3]).toMatchObject({
      method: 'POST',
      path: '/v1/automation/sharing-schedules',
      body: { platform: 'poshmark', roundsPerDay: 3 },
      idempotencyKey: 'k1',
    });
    expect(calls[4]).toMatchObject({ method: 'PATCH', path: '/v1/automation/sharing-schedules/s1', body: { enabled: false } });
    expect(calls[5]).toMatchObject({ method: 'DELETE', path: '/v1/automation/sharing-schedules/s1' });
    expect(calls[6]).toMatchObject({ method: 'POST', path: '/v1/automation/sharing-schedules/s1/run' });
  });

  it('is on the client as sharingSchedules', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.sharingSchedules).toBeInstanceOf(SharingSchedulesResource);
  });
});
