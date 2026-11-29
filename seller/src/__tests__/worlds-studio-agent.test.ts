import { describe, expect, it, vi } from 'vitest';
import { WorldsStudioAgentResource, createClient } from '../index.js';
import type { HttpClient } from '../client.js';

describe('WorldsStudioAgentResource', () => {
  it('walks the whole build loop on /v1 paths', async () => {
    const calls: Array<Record<string, unknown>> = [];
    const http = { request: vi.fn(async (o) => { calls.push(o); return {}; }) } as unknown as HttpClient;
    const s = new WorldsStudioAgentResource(http);
    await s.classes('Part');
    await s.tree('e1', 'p1', { path: 'Workspace', depth: 2 });
    await s.instance('e1', 'p1', { path: 'Workspace.Floor' });
    await s.find('e1', 'p1', { class: 'Part' });
    await s.snapshot('e1', 'p1', { view: 'front', labels: false });
    await s.edits('e1', 'p1', { edits: [{ op: 'insert', parentPath: 'Workspace', class: 'Part', name: 'Floor' }], batch: 'b1', note: 'floor' });
    await s.readScript('e1', 'p1', 'ServerScripts.Main');
    await s.writeScript('e1', 'p1', 'ServerScripts.Main', 'print(1)');
    await s.commitScript('e1', 'p1', 'ServerScripts.Main');
    await s.discardScript('e1', 'p1', 'ServerScripts.Main');
    await s.insertAsset('e1', 'p1', { assetId: 'a1', parentPath: 'Workspace' });
    await s.problems('e1', 'p1');
    await s.playtest('e1', 'p1');
    await s.output('e1', 'p1', { since: 10 });
    await s.stopPlaytest('e1', 'p1');
    await s.publish('e1', 'p1', { access: 'unlisted' });
    const B = '/v1/worlds/experiences/e1/places/p1/studio';
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/worlds/studio/classes',
      `GET ${B}/tree`, `GET ${B}/instance`, `GET ${B}/find`, `GET ${B}/snapshot`,
      `POST ${B}/edits`,
      `GET ${B}/script`, `PUT ${B}/script`, `POST ${B}/script/commit`, `DELETE ${B}/script`,
      `POST ${B}/insert-asset`, `GET ${B}/problems`, `POST ${B}/playtest`, `GET ${B}/output`, `POST ${B}/playtest/stop`, `POST ${B}/publish`,
    ]);
    expect(calls[0]!.query).toEqual({ name: 'Part' });
    expect(calls[4]!.query).toEqual({ view: 'front', labels: 'false' });
    expect(calls[5]!.body).toEqual({ edits: [{ op: 'insert', parentPath: 'Workspace', class: 'Part', name: 'Floor' }], batch: 'b1', note: 'floor' });
    expect(calls[7]!.body).toEqual({ path: 'ServerScripts.Main', source: 'print(1)' });
    expect(calls[9]!.query).toEqual({ path: 'ServerScripts.Main' });
  });

  it('is on the client', () => {
    const c = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(c.worldsStudioAgent).toBeInstanceOf(WorldsStudioAgentResource);
  });
});
