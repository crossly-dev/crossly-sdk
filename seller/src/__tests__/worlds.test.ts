import { describe, expect, it, vi } from 'vitest';
import { WorldsResource, createClient } from '../index.js';
import type { HttpClient } from '../client.js';

function recorder() {
  const calls: Array<Record<string, unknown>> = [];
  const http = { request: vi.fn(async (opts) => { calls.push(opts); return {} as unknown; }) } as unknown as HttpClient;
  return { calls, http };
}

describe('WorldsResource', () => {
  it('experiences: list, create, get, update, open, close, archive', async () => {
    const { calls, http } = recorder();
    const w = new WorldsResource(http);
    await w.list({ limit: 10 });
    await w.create({ name: 'Obby' }, { idempotencyKey: 'k1' });
    await w.get('e/1');
    await w.update('e1', { genre: 'obby' });
    await w.open('e1');
    await w.close('e1');
    await w.archive('e1');
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/worlds/experiences',
      'POST /v1/worlds/experiences',
      'GET /v1/worlds/experiences/e%2F1',
      'PATCH /v1/worlds/experiences/e1',
      'POST /v1/worlds/experiences/e1/open',
      'POST /v1/worlds/experiences/e1/close',
      'POST /v1/worlds/experiences/e1/archive',
    ]);
    expect(calls[1]).toMatchObject({ body: { name: 'Obby' }, idempotencyKey: 'k1' });
  });

  it('places, versions, publish, servers, reserved, join, prefs', async () => {
    const { calls, http } = recorder();
    const w = new WorldsResource(http);
    const bundle = { format: 'crossly-worlds-project/1' as const, files: [{ path: 'world.json', text: '{}' }] };
    await w.places('e1');
    await w.createPlace('e1', { name: 'Arena' });
    await w.updatePlace('e1', 'p1', { maxPlayers: 20 });
    await w.setStartPlace('e1', 'p1');
    await w.versions('e1', 'p1');
    await w.uploadVersion('e1', 'p1', bundle, 'first');
    await w.publishVersion('e1', 'p1', 'v1');
    await w.servers('e1');
    await w.reserveServer('e1', 'p1', { label: 'finals' });
    await w.join('e1', { followUserId: 'u2' });
    await w.prefs();
    await w.setPrefs({ shareWalletAddress: true });
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/worlds/experiences/e1/places',
      'POST /v1/worlds/experiences/e1/places',
      'PATCH /v1/worlds/experiences/e1/places/p1',
      'POST /v1/worlds/experiences/e1/places/p1/start',
      'GET /v1/worlds/experiences/e1/places/p1/versions',
      'POST /v1/worlds/experiences/e1/places/p1/versions',
      'POST /v1/worlds/experiences/e1/places/p1/versions/v1/publish',
      'GET /v1/worlds/experiences/e1/servers',
      'POST /v1/worlds/experiences/e1/reserved-servers',
      'POST /v1/worlds/experiences/e1/join',
      'GET /v1/worlds/me/prefs',
      'PUT /v1/worlds/me/prefs',
    ]);
    expect(calls[5]).toMatchObject({ body: { bundle, notes: 'first' } });
    expect(calls[8]).toMatchObject({ body: { placeId: 'p1', label: 'finals' } });
  });

  it('is on the client as `worlds`', () => {
    const c = createClient({ pat: 'crossly_pat_test' });
    expect(c.worlds).toBeInstanceOf(WorldsResource);
  });
});
