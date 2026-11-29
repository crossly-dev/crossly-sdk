import { describe, expect, it, vi } from 'vitest';
import { WorldsStudioResource, createClient } from '../index.js';
import type { HttpClient } from '../client.js';

describe('WorldsStudioResource', () => {
  it('drafts, checks, publish steps, rollout, rollback, test, listings', async () => {
    const calls: Array<Record<string, unknown>> = [];
    const http = { request: vi.fn(async (o) => { calls.push(o); return {}; }) } as unknown as HttpClient;
    const s = new WorldsStudioResource(http);
    const project = { world: { name: 'X' }, place: { format: 'crossly-place/1' as const, services: {} } };
    await s.draft('e1', 'p1');
    await s.saveDraft('e1', 'p1', project, 3);
    await s.checks('e1', 'p1', project);
    await s.cloudTest('e1', 'p1');
    await s.rollback('e1', 'p1', 'v1');
    await s.publishes('e1', 'p1');
    await s.startPublish('e1', 'p1', { versionId: 'v2' }, { idempotencyKey: 'k' });
    await s.publish('e1', 'r1');
    await s.updatePublish('e1', 'r1', { access: 'unlisted' });
    await s.submitPublish('e1', 'r1');
    await s.rollout('e1', 'r1', 25);
    await s.haltRollout('e1', 'r1', 'crashes');
    await s.cancelPublish('e1', 'r1');
    await s.shopListings({ q: 'denim' });
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/worlds/experiences/e1/places/p1/draft',
      'PUT /v1/worlds/experiences/e1/places/p1/draft',
      'POST /v1/worlds/experiences/e1/places/p1/checks',
      'POST /v1/worlds/experiences/e1/places/p1/test',
      'POST /v1/worlds/experiences/e1/places/p1/versions/v1/rollback',
      'GET /v1/worlds/experiences/e1/places/p1/publishes',
      'POST /v1/worlds/experiences/e1/places/p1/publishes',
      'GET /v1/worlds/experiences/e1/publishes/r1',
      'PATCH /v1/worlds/experiences/e1/publishes/r1',
      'POST /v1/worlds/experiences/e1/publishes/r1/submit',
      'POST /v1/worlds/experiences/e1/publishes/r1/rollout',
      'POST /v1/worlds/experiences/e1/publishes/r1/halt',
      'POST /v1/worlds/experiences/e1/publishes/r1/cancel',
      'GET /v1/worlds/shop-listings',
    ]);
    expect(calls[1]).toMatchObject({ body: { project, baseRevision: 3 } });
    expect(calls[6]).toMatchObject({ body: { versionId: 'v2' }, idempotencyKey: 'k' });
    expect(calls[10]).toMatchObject({ body: { percent: 25 } });
  });
  it('is on the client', () => {
    expect(createClient({ pat: 'crossly_pat_test' }).worldsStudio).toBeInstanceOf(WorldsStudioResource);
  });
});
