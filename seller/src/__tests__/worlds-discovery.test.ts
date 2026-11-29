import { describe, expect, it, vi } from 'vitest';
import { WorldsResource } from '../index.js';
import type { HttpClient } from '../client.js';

function recorder() {
  const calls: Array<Record<string, unknown>> = [];
  const http = { request: vi.fn(async (opts) => { calls.push(opts); return {} as unknown; }) } as unknown as HttpClient;
  return { calls, http };
}

describe('WorldsResource discovery', () => {
  it('rows, charts, search, plaza hit the v1 discovery reads', async () => {
    const { calls, http } = recorder();
    const w = new WorldsResource(http);
    await w.discover();
    await w.chart('top-rated', { genre: 'obby', limit: 5 });
    await w.search({ q: 'obby', device: 'phone', players: 4, live: true });
    await w.plaza();
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/worlds/discover/rows',
      'GET /v1/worlds/charts/top-rated',
      'GET /v1/worlds/search',
      'GET /v1/worlds/plaza',
    ]);
    expect(calls[1]).toMatchObject({ query: { genre: 'obby', limit: 5 } });
    expect(calls[2]).toMatchObject({ query: { q: 'obby', device: 'phone', players: 4, live: true } });
  });

  it('votes, favourites and your standing (keys are encoded)', async () => {
    const { calls, http } = recorder();
    const w = new WorldsResource(http);
    await w.discovery('worlds:0f8fad5b-d9cb-469f-a165-000000000000');
    await w.vote('tcg:grail-hunters', 'up');
    await w.vote('tcg:grail-hunters', null);
    await w.favorite('cards:pokemon', true);
    await w.favorites();
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/worlds/discover/experiences/worlds%3A0f8fad5b-d9cb-469f-a165-000000000000',
      'PUT /v1/worlds/votes',
      'PUT /v1/worlds/votes',
      'PUT /v1/worlds/favorites',
      'GET /v1/worlds/favorites',
    ]);
    expect(calls[1]).toMatchObject({ body: { key: 'tcg:grail-hunters', vote: 'up' } });
    expect(calls[2]).toMatchObject({ body: { key: 'tcg:grail-hunters', vote: null } });
    expect(calls[3]).toMatchObject({ body: { key: 'cards:pokemon', favorite: true } });
  });

  it('buyer-led links both ways', async () => {
    const { calls, http } = recorder();
    const w = new WorldsResource(http);
    await w.linksForListing('nike-dunk-1');
    await w.linksForSeller('kicks.corner');
    await w.linksForCardGame('grail-hunters');
    await w.shopOf('e1');
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/worlds/links/listing/nike-dunk-1',
      'GET /v1/worlds/links/seller/kicks.corner',
      'GET /v1/worlds/links/card-game/grail-hunters',
      'GET /v1/worlds/experiences/e1/shop',
    ]);
  });
});
