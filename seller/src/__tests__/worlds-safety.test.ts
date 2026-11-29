import { describe, expect, it, vi } from 'vitest';
import { WorldsSafetyResource, createClient } from '../index.js';
import type { HttpClient } from '../client.js';

function recorder() {
  const calls: Array<Record<string, unknown>> = [];
  const http = { request: vi.fn(async (opts) => { calls.push(opts); return {} as unknown; }) } as unknown as HttpClient;
  return { calls, http };
}

describe('WorldsSafetyResource', () => {
  it('policy, report, moderation, reports, appeals', async () => {
    const { calls, http } = recorder();
    const s = new WorldsSafetyResource(http);
    await s.policy();
    await s.report({ targetKind: 'player', experienceId: 'e1', serverId: 'srv_x', targetSub: 'AbCdEfGh12', reason: 'harassment' });
    await s.moderation('e/1');
    await s.reports('e1', { limit: 5, cursor: 'c' });
    await s.appeal('e1', 'a1', 'This takedown misread a sign in the lobby.');
    await s.appeals();
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/worlds/policy/me',
      'POST /v1/worlds/reports',
      'GET /v1/worlds/experiences/e%2F1/moderation',
      'GET /v1/worlds/experiences/e1/moderation/reports',
      'POST /v1/worlds/experiences/e1/moderation/appeals',
      'GET /v1/worlds/appeals',
    ]);
    expect(calls[1]).toMatchObject({ body: { targetKind: 'player', reason: 'harassment' } });
    expect(calls[3]).toMatchObject({ query: { limit: 5, cursor: 'c' } });
    expect(calls[4]).toMatchObject({ body: { actionId: 'a1' } });
  });

  it('game appeals: targets + history, and filing with evidence', async () => {
    const { calls, http } = recorder();
    const s = new WorldsSafetyResource(http);
    await s.gameAppeals('e1');
    await s.fileGameAppeal('e1', { kind: 'asset', targetId: 'ab'.repeat(32), reason: 'This texture is ours; the licence is linked.', evidence: ['https://example.test/licence'] });
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/worlds/experiences/e1/moderation/appeals',
      'POST /v1/worlds/experiences/e1/moderation/appeals',
    ]);
    expect(calls[1]).toMatchObject({ body: { kind: 'asset', evidence: ['https://example.test/licence'] } });
  });

  it('ban list management by sub', async () => {
    const { calls, http } = recorder();
    const s = new WorldsSafetyResource(http);
    await s.bans('e1');
    await s.ban('e1', { sub: 'AbCdEfGh12', duration: 86_400, reason: 'griefing', applyToAlts: true });
    await s.getBan('e1', 'AbCdEfGh12');
    await s.unban('e1', 'AbCdEfGh12');
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/worlds/experiences/e1/bans',
      'POST /v1/worlds/experiences/e1/bans',
      'GET /v1/worlds/experiences/e1/bans/AbCdEfGh12',
      'DELETE /v1/worlds/experiences/e1/bans/AbCdEfGh12',
    ]);
    expect(calls[1]).toMatchObject({ body: { sub: 'AbCdEfGh12', duration: 86_400, applyToAlts: true } });
  });

  it('is wired on the client', () => {
    const c = createClient({ pat: 'crossly_pat_test' });
    expect(c.worldsSafety).toBeInstanceOf(WorldsSafetyResource);
  });
});
