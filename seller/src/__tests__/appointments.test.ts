import { describe, expect, it, vi } from 'vitest';
import { AppointmentsResource, createClient } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; query?: Record<string, string>; body?: unknown; storefrontId?: string }> = [];
  const request = vi.fn(async (opts) => { calls.push(opts); return {} as unknown; });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('AppointmentsResource', () => {
  it('maps types, hours and slots onto /v1/appointments', async () => {
    const { http, calls } = makeSpy();
    const r = new AppointmentsResource(http);
    await r.types({ storefrontId: 'sf-1' });
    await r.createType({ title: 'Viewing', durationMinutes: 30, location: { kind: 'video' } });
    await r.updateType('evt 1', { active: false });
    await r.slots('evt_1', { start: '2026-12-01', end: '2026-12-07', timeZone: 'UTC' });
    await r.availability();
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/appointments/types', storefrontId: 'sf-1' });
    expect(calls[1]).toMatchObject({ method: 'POST', path: '/v1/appointments/types', body: { title: 'Viewing' } });
    expect(calls[2]).toMatchObject({ method: 'PATCH', path: '/v1/appointments/types/evt%201', body: { active: false } });
    expect(calls[3]).toMatchObject({ method: 'GET', path: '/v1/appointments/types/evt_1/slots', query: { start: '2026-12-01', end: '2026-12-07', timeZone: 'UTC' } });
    expect(calls[4]).toMatchObject({ method: 'GET', path: '/v1/appointments/availability' });
  });

  it('maps bookings and the buyer side, dropping unset options', async () => {
    const { http, calls } = makeSpy();
    const r = new AppointmentsResource(http);
    await r.bookings();
    await r.bookings({ when: 'past', limit: 10 });
    await r.cancel('bkg_1', 'Closed');
    await r.reschedule('bkg_1', '2026-12-03T15:00:00Z');
    await r.noShow('bkg_1');
    await r.mine();
    await r.cancelMine('a-1');
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/appointments/bookings', query: undefined });
    expect(calls[1]).toMatchObject({ query: { when: 'past', limit: '10' } });
    expect(calls[2]).toMatchObject({ method: 'POST', path: '/v1/appointments/bookings/bkg_1/cancel', body: { reason: 'Closed' } });
    expect(calls[3]).toMatchObject({ method: 'POST', path: '/v1/appointments/bookings/bkg_1/reschedule', body: { startAt: '2026-12-03T15:00:00Z' } });
    expect(calls[4]).toMatchObject({ method: 'POST', path: '/v1/appointments/bookings/bkg_1/no-show' });
    expect(calls[5]).toMatchObject({ method: 'GET', path: '/v1/buyer/appointments' });
    expect(calls[6]).toMatchObject({ method: 'POST', path: '/v1/buyer/appointments/a-1/cancel', body: {} });
  });

  it('is on the client as appointments', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.appointments).toBeInstanceOf(AppointmentsResource);
  });
});
