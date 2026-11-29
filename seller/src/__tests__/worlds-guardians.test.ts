import { describe, expect, it, vi } from 'vitest';
import { WorldsGuardiansResource, createClient } from '../index.js';
import type { HttpClient } from '../client.js';

function recorder() {
  const calls: Array<Record<string, unknown>> = [];
  const http = { request: vi.fn(async (opts) => { calls.push(opts); return {} as unknown; }) } as unknown as HttpClient;
  return { calls, http };
}

describe('WorldsGuardiansResource', () => {
  it('Mature: status, opt-in, ID check', async () => {
    const { calls, http } = recorder();
    const g = new WorldsGuardiansResource(http);
    await g.matureStatus();
    await g.setShowMature(true);
    await g.verifyMatureAge('/shop/settings/mature');
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual(['GET /v1/worlds/mature', 'PUT /v1/worlds/mature', 'POST /v1/worlds/mature/verify']);
    expect(calls[1]).toMatchObject({ body: { showMature: true } });
    expect(calls[2]).toMatchObject({ body: { returnPath: '/shop/settings/mature' } });
  });

  it('parental controls: child side and parent side', async () => {
    const { calls, http } = recorder();
    const g = new WorldsGuardiansResource(http);
    await g.parentalMe();
    await g.inviteParent();
    await g.withdrawParentInvite();
    await g.acceptParentInvite('ABCD-EFGH-JKLM', '4826');
    await g.children();
    await g.child('c/1', { days: 30 });
    await g.setChildControls('c1', '4826', { maxRating: 'teen', chat: 'friends', monthlySpendLimitCents: 1500 });
    await g.changeParentPin('c1', '4826', '7391');
    await g.unlinkChild('c1', '7391');
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/worlds/parental/me',
      'POST /v1/worlds/parental/invite',
      'DELETE /v1/worlds/parental/invite',
      'POST /v1/worlds/parental/accept',
      'GET /v1/worlds/parental/children',
      'GET /v1/worlds/parental/children/c%2F1',
      'PATCH /v1/worlds/parental/children/c1',
      'POST /v1/worlds/parental/children/c1/pin',
      'POST /v1/worlds/parental/children/c1/unlink',
    ]);
    expect(calls[3]).toMatchObject({ body: { code: 'ABCD-EFGH-JKLM', pin: '4826' } });
    expect(calls[5]).toMatchObject({ query: { days: 30 } });
    expect(calls[6]).toMatchObject({ body: { pin: '4826', settings: { maxRating: 'teen', chat: 'friends', monthlySpendLimitCents: 1500 } } });
    expect(calls[7]).toMatchObject({ body: { pin: '4826', newPin: '7391' } });
  });

  it('rating questionnaire and transparency', async () => {
    const { calls, http } = recorder();
    const g = new WorldsGuardiansResource(http);
    await g.ratingQuestionnaire();
    await g.computeRating({ version: 2, violence: 'intense' });
    await g.transparencyReports();
    await g.transparencyReport('2026-09');
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/worlds/rating/questionnaire', 'POST /v1/worlds/rating/compute', 'GET /v1/worlds/transparency', 'GET /v1/worlds/transparency/2026-09',
    ]);
    expect(calls[1]).toMatchObject({ body: { answers: { violence: 'intense' } } });
  });

  it('is wired on the client', () => {
    const c = createClient({ pat: 'crossly_pat_test' });
    expect(c.worldsGuardians).toBeInstanceOf(WorldsGuardiansResource);
  });
});
