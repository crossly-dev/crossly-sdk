/**
 * WorldsAdsResource: the in-game ads paths (roadmap N3), on the client.
 */
import { describe, expect, it, vi } from 'vitest';
import { WorldsAdsResource, createClient } from '../index.js';
import type { HttpClient } from '../client.js';

describe('WorldsAdsResource', () => {
  it('hits the v1 paths', async () => {
    const calls: Array<{ method: string; path: string; query?: unknown; body?: unknown }> = [];
    const http = { request: vi.fn(async (opts) => { calls.push(opts); return {} as unknown; }) } as unknown as HttpClient;
    const r = new WorldsAdsResource(http);
    await r.forExperience('e1', 2);
    await r.settings('e1');
    await r.setSettings('e1', { enabled: true });
    await r.report('e1', 7);
    expect(calls).toEqual([
      { method: 'GET', path: '/v1/worlds/experiences/e1/ads', query: { slots: 2 } },
      { method: 'GET', path: '/v1/worlds/experiences/e1/ad-settings' },
      { method: 'PUT', path: '/v1/worlds/experiences/e1/ad-settings', body: { enabled: true } },
      { method: 'GET', path: '/v1/worlds/experiences/e1/ads/report', query: { days: 7 } },
    ]);
  });

  it('is on the client', () => {
    expect(createClient({ pat: 'crossly_pat_test' }).worldsAds).toBeInstanceOf(WorldsAdsResource);
  });
});
