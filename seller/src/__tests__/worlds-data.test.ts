import { describe, expect, it, vi } from 'vitest';
import { WorldsDataResource } from '../index.js';
import type { HttpClient } from '../client.js';

function recorder() {
  const calls: Array<Record<string, unknown>> = [];
  const http = { request: vi.fn(async (opts) => { calls.push(opts); return {} as unknown; }) } as unknown as HttpClient;
  return { calls, http };
}

describe('WorldsDataResource', () => {
  it('DataStores: usage, stores, keys, get, set (If-Match as ifVersion), increment, remove, versions', async () => {
    const { calls, http } = recorder();
    const d = new WorldsDataResource(http);
    await d.usage('e1');
    await d.listStores('e1');
    await d.listKeys('e1', 'PlayerData', { prefix: 'Player_', limit: 10 });
    await d.get('e1', 'PlayerData', 'Player/x');
    await d.set('e1', 'PlayerData', 'k', { value: { coins: 5 }, ifVersion: 2, userIds: ['abcdefghijklmnopqrstuv'] });
    await d.increment('e1', 'Counters', 'visits', { by: 3 });
    await d.remove('e1', 'PlayerData', 'k', { ifVersion: 3 });
    await d.listVersions('e1', 'PlayerData', 'k');
    await d.getVersion('e1', 'PlayerData', 'k', 2);
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/worlds/experiences/e1/data/usage',
      'GET /v1/worlds/experiences/e1/datastores',
      'GET /v1/worlds/experiences/e1/datastores/PlayerData/entries',
      'GET /v1/worlds/experiences/e1/datastores/PlayerData/entries/Player%2Fx',
      'PUT /v1/worlds/experiences/e1/datastores/PlayerData/entries/k',
      'POST /v1/worlds/experiences/e1/datastores/Counters/entries/visits/increment',
      'DELETE /v1/worlds/experiences/e1/datastores/PlayerData/entries/k',
      'GET /v1/worlds/experiences/e1/datastores/PlayerData/entries/k/versions',
      'GET /v1/worlds/experiences/e1/datastores/PlayerData/entries/k/versions/2',
    ]);
    expect(calls[2]).toMatchObject({ query: { prefix: 'Player_', limit: 10 } });
    expect(calls[4]).toMatchObject({ body: { value: { coins: 5 }, ifVersion: 2 } });
    expect(calls[6]).toMatchObject({ query: { ifVersion: 3 } });
  });

  it('OrderedStores, MemoryStores and Messaging', async () => {
    const { calls, http } = recorder();
    const d = new WorldsDataResource(http);
    await d.ordered('e1', 'Wins', { order: 'desc', limit: 10 });
    await d.orderedIncrement('e1', 'Wins', 'k', { by: 1 });
    await d.queueAdd('e1', 'mm', { value: { sub: 's' }, ttlSeconds: 60, priority: 5 });
    await d.queueRead('e1', 'mm', { count: 2, invisibilitySeconds: 30 });
    await d.queueRemove('e1', 'mm', 'r-1');
    await d.queuePeek('e1', 'mm');
    await d.mapSet('e1', 'parties', 'p1', { value: 1, ttlSeconds: 30, ifVersion: null });
    await d.sortedRange('e1', 'ladder', { order: 'asc' });
    await d.publish('e1', 'boss/spawn', { hp: 900 });
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/worlds/experiences/e1/ordered/Wins',
      'POST /v1/worlds/experiences/e1/ordered/Wins/entries/k/increment',
      'POST /v1/worlds/experiences/e1/memory/queues/mm/items',
      'POST /v1/worlds/experiences/e1/memory/queues/mm/read',
      'DELETE /v1/worlds/experiences/e1/memory/queues/mm/reads/r-1',
      'GET /v1/worlds/experiences/e1/memory/queues/mm',
      'PUT /v1/worlds/experiences/e1/memory/maps/parties/p1',
      'GET /v1/worlds/experiences/e1/memory/sorted/ladder',
      'POST /v1/worlds/experiences/e1/messaging/boss%2Fspawn',
    ]);
    expect(calls[8]).toMatchObject({ body: { message: { hp: 900 } } });
  });
});
