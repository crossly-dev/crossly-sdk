import { describe, expect, it, vi } from 'vitest';
import { ToolboxResource, WorldsTeamResource, createClient, studioRealtimeUrl } from '../index.js';
import type { HttpClient } from '../client.js';

function recorder() {
  const calls: Array<Record<string, unknown>> = [];
  const http = { request: vi.fn(async (o) => { calls.push(o); return {}; }) } as unknown as HttpClient;
  return { calls, http };
}

describe('WorldsTeamResource', () => {
  it('collaborators, invitations, activity, splits, co-editing and script drafts', async () => {
    const { calls, http } = recorder();
    const t = new WorldsTeamResource(http);
    await t.team('e1');
    await t.invite('e1', { handle: 'maya', role: 'builder' }, { idempotencyKey: 'k' });
    await t.setRole('e1', 'u2', 'scripter');
    await t.remove('e1', 'u2');
    await t.collaborations();
    await t.acceptInvite('e1');
    await t.declineInvite('e1');
    await t.activity('e1', { limit: 20 });
    await t.revert('e1', 'a1');
    await t.splits('e1');
    await t.setSplits('e1', [{ userId: 'u1', bps: 7000 }, { userId: 'u2', bps: 3000 }]);
    await t.session('e1', 'p1');
    await t.opsSince('e1', 'p1', 12);
    await t.sendOps('e1', 'p1', { baseSeq: 12, ops: [{ t: 'prop', id: 'n1', key: 'Color', value: [1, 0, 0] }] });
    await t.save('e1', 'p1');
    await t.scriptDrafts('e1', 'p1');
    await t.saveScriptDraft('e1', 'p1', 'n9', 'print(1)');
    await t.commitScript('e1', 'p1', 'n9', { baseSource: 'x' });
    await t.discardScriptDraft('e1', 'p1', 'n9');
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/worlds/experiences/e1/team',
      'POST /v1/worlds/experiences/e1/collaborators',
      'PATCH /v1/worlds/experiences/e1/collaborators/u2',
      'DELETE /v1/worlds/experiences/e1/collaborators/u2',
      'GET /v1/worlds/collaborations',
      'POST /v1/worlds/collaborations/e1/accept',
      'POST /v1/worlds/collaborations/e1/decline',
      'GET /v1/worlds/experiences/e1/activity',
      'POST /v1/worlds/experiences/e1/activity/a1/revert',
      'GET /v1/worlds/experiences/e1/splits',
      'PUT /v1/worlds/experiences/e1/splits',
      'GET /v1/worlds/experiences/e1/places/p1/collab',
      'GET /v1/worlds/experiences/e1/places/p1/collab/ops',
      'POST /v1/worlds/experiences/e1/places/p1/collab/ops',
      'POST /v1/worlds/experiences/e1/places/p1/collab/save',
      'GET /v1/worlds/experiences/e1/places/p1/collab/scripts',
      'PUT /v1/worlds/experiences/e1/places/p1/collab/scripts/n9',
      'POST /v1/worlds/experiences/e1/places/p1/collab/scripts/n9/commit',
      'DELETE /v1/worlds/experiences/e1/places/p1/collab/scripts/n9',
    ]);
    expect(calls[1]).toMatchObject({ body: { handle: 'maya', role: 'builder' }, idempotencyKey: 'k' });
    expect(calls[2]).toMatchObject({ body: { role: 'scripter' } });
    expect(calls[10]).toMatchObject({ body: { shares: [{ userId: 'u1', bps: 7000 }, { userId: 'u2', bps: 3000 }] } });
    expect(calls[12]).toMatchObject({ query: { since: 12 } });
    expect(calls[16]).toMatchObject({ body: { source: 'print(1)' } });
  });

  it('builds the realtime URL', () => {
    expect(studioRealtimeUrl('https://crossly.net/', 'p 1')).toBe('wss://crossly.net/api/v1/realtime/studio/p%201');
  });
});

describe('ToolboxResource', () => {
  it('search, detail, use, buy, refund, library and authoring', async () => {
    const { calls, http } = recorder();
    const tb = new ToolboxResource(http);
    await tb.search({ q: 'door', kind: 'model', price: 'free' });
    await tb.asset('a1');
    await tb.use('a1', { experienceId: 'e1', placeId: 'p1', insert: true });
    await tb.purchase('a1');
    await tb.getPurchase('pu1');
    await tb.refund('pu1', 'wrong asset');
    await tb.library();
    await tb.mine();
    await tb.publish({ kind: 'model', name: 'Door', priceCents: 0, payload: { nodes: [{ class: 'Part' }] } });
    await tb.update('a1', { priceCents: 299 });
    await tb.newVersion('a1', { payload: { nodes: [{ class: 'Part' }] }, notes: 'v2' });
    await tb.retire('a1');
    await tb.sales({ limit: 10 });
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/toolbox/assets',
      'GET /v1/toolbox/assets/a1',
      'POST /v1/toolbox/assets/a1/use',
      'POST /v1/toolbox/assets/a1/purchase',
      'GET /v1/toolbox/purchases/pu1',
      'POST /v1/toolbox/purchases/pu1/refund',
      'GET /v1/toolbox/library',
      'GET /v1/toolbox/mine',
      'POST /v1/toolbox/assets',
      'PATCH /v1/toolbox/assets/a1',
      'POST /v1/toolbox/assets/a1/versions',
      'POST /v1/toolbox/assets/a1/retire',
      'GET /v1/toolbox/sales',
    ]);
    expect(calls[0]).toMatchObject({ query: { q: 'door', kind: 'model', price: 'free' } });
    expect(calls[2]).toMatchObject({ body: { experienceId: 'e1', placeId: 'p1', insert: true } });
    expect(calls[5]).toMatchObject({ body: { reason: 'wrong asset' } });
  });

  it('both are on the client', () => {
    const c = createClient({ pat: 'crossly_pat_test' });
    expect(c.worldsTeam).toBeInstanceOf(WorldsTeamResource);
    expect(c.toolbox).toBeInstanceOf(ToolboxResource);
  });
});
