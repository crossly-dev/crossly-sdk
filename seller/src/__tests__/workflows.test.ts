import { describe, expect, it, vi } from 'vitest';
import { createClient, WorkflowsResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

const graph = { version: 1 as const, nodes: [], edges: [] };

describe('WorkflowsResource', () => {
  it('maps every workflow method to its /v1 route', async () => {
    const { http, calls } = makeSpy();
    const w = new WorkflowsResource(http);
    await w.list({ active: false, tag: 'sale' });
    await w.get('w1');
    await w.create({ name: 'Weekend sale', graph }, { idempotencyKey: 'k1' });
    await w.update('w1', { version: 3, name: 'n' }, { idempotencyKey: 'k2' });
    await w.delete('w1', { idempotencyKey: 'k3' });
    await w.activate('w1');
    await w.deactivate('w1');
    await w.duplicate('w1', { name: 'Copy' });
    await w.listVersions('w1');
    await w.restoreVersion('w1', 2, { version: 3 });
    await w.export('w1', { pinnedData: true });
    await w.import({ format: 'crossly.workflow', graph }, { name: 'Imported' });
    await w.validate(graph);
    await w.previewExpression({ value: '{{ $json.priceCents }}', item: { priceCents: 100 } });
    await w.rotateWebhook('w1', 'hook', { withSecret: true });
    await w.draftFromPrompt({ prompt: 'Every Monday drop 10% on stale items', timezone: 'UTC' }, { idempotencyKey: 'k4' });

    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/workflows',
      'GET /v1/workflows/w1',
      'POST /v1/workflows',
      'PUT /v1/workflows/w1',
      'DELETE /v1/workflows/w1',
      'POST /v1/workflows/w1/activate',
      'POST /v1/workflows/w1/deactivate',
      'POST /v1/workflows/w1/duplicate',
      'GET /v1/workflows/w1/versions',
      'POST /v1/workflows/w1/versions/2/restore',
      'GET /v1/workflows/w1/export',
      'POST /v1/workflows/import',
      'POST /v1/workflows/validate',
      'POST /v1/workflows/expressions/preview',
      'POST /v1/workflows/w1/webhooks/hook/rotate',
      'POST /v1/workflows/draft-from-prompt',
    ]);
    expect(calls[0].query).toEqual({ active: 'false', tag: 'sale' });
    expect(calls[2]).toMatchObject({ body: { from: 'blank', name: 'Weekend sale', graph }, idempotencyKey: 'k1' });
    expect(calls[3]).toMatchObject({ body: { version: 3, name: 'n' }, idempotencyKey: 'k2' });
    expect(calls[10].query).toEqual({ pinnedData: 'true' });
    expect(calls[11].body).toEqual({ document: { format: 'crossly.workflow', graph }, name: 'Imported' });
    expect(calls[15]).toMatchObject({ body: { prompt: 'Every Monday drop 10% on stale items', timezone: 'UTC' }, idempotencyKey: 'k4' });
  });

  it('maps catalog, templates, sales, runs and approvals', async () => {
    const { http, calls } = makeSpy();
    const w = new WorkflowsResource(http);
    await w.catalog();
    await w.templates({ q: 'sale' });
    await w.useTemplate('weekend-sale', { activate: true });
    await w.activeSales();
    await w.test('w1', { mode: 'dry' });
    await w.run('w1', { listingIds: ['l1'] });
    await w.runOn('w1', { orderIds: ['o1'] });
    await w.listRuns({ status: ['failed', 'waiting'], limit: 10 });
    await w.listRuns({ workflowId: 'w1', page: 2 });
    await w.getRun('r1');
    await w.getNodeRun('r1', 'drop');
    await w.cancelRun('r1');
    await w.retryRun('r1');
    await w.listApprovals({ status: ['pending', 'expired'] });
    await w.decideApproval('a1', { decision: 'approved', note: 'ok' });

    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/workflows/catalog',
      'GET /v1/workflows/templates',
      'POST /v1/workflows/templates/weekend-sale/use',
      'GET /v1/workflows/sales/active',
      'POST /v1/workflows/w1/test',
      'POST /v1/workflows/w1/run',
      'POST /v1/workflows/run-on',
      'GET /v1/workflow-runs',
      'GET /v1/workflows/w1/runs',
      'GET /v1/workflow-runs/r1',
      'GET /v1/workflow-runs/r1/nodes/drop',
      'POST /v1/workflow-runs/r1/cancel',
      'POST /v1/workflow-runs/r1/retry',
      'GET /v1/workflow-approvals',
      'POST /v1/workflow-approvals/a1/decide',
    ]);
    expect(calls[6].body).toEqual({ workflowId: 'w1', orderIds: ['o1'] });
    // Multi-value filters go comma-separated, the way the server parses them.
    expect(calls[7].query).toEqual({ limit: 10, status: 'failed,waiting' });
    expect(calls[8].query).toEqual({ page: 2, status: undefined });
    expect(calls[13].query).toEqual({ status: 'pending,expired' });
  });

  it('maps the unified waiting queue: list across kinds, decide by kind + id', async () => {
    const { http, calls } = makeSpy();
    const w = new WorkflowsResource(http);
    await w.listWaiting({ kinds: ['reprice', 'detected_event'], state: 'decided', limit: 10 });
    await w.listWaiting();
    await w.decideWaiting('reprice', 'e1', { decision: 'approved' }, { idempotencyKey: 'k1' });
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/approvals',
      'GET /v1/approvals',
      'POST /v1/approvals/reprice/e1/decide',
    ]);
    expect(calls[0].query).toEqual({ state: 'decided', limit: 10, kinds: 'reprice,detected_event' });
    expect(calls[1].query).toEqual({ kinds: undefined });
    expect(calls[2].body).toEqual({ decision: 'approved' });
  });

  it('ends a sale, filters by legacy ref and sends the creator time zone', async () => {
    const { http, calls } = makeSpy();
    const w = new WorkflowsResource(http);
    await w.sales.end('s1', { idempotencyKey: 'k9' });
    await w.sales.active();
    await w.list({ legacyRef: 'rule:r1' });
    await w.create({ name: 'Nightly', timezone: 'America/Chicago', templateId: 'weekend-sale' });
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'POST /v1/workflows/sales/s1/end',
      'GET /v1/workflows/sales/active',
      'GET /v1/workflows',
      'POST /v1/workflows',
    ]);
    expect(calls[0]).toMatchObject({ body: {}, idempotencyKey: 'k9' });
    expect(calls[2].query).toEqual({ legacyRef: 'rule:r1', active: undefined });
    expect(calls[3].body).toEqual({ from: 'blank', name: 'Nightly', timezone: 'America/Chicago', templateId: 'weekend-sale' });
  });

  it('keeps the old chain methods on the deprecated /v1/workflow-chains facade', async () => {
    const { http, calls } = makeSpy();
    const w = new WorkflowsResource(http);
    await w.listChains();
    await w.getChain('c1');
    await w.createChain({ name: 'c', triggerId: 'listing.sold', steps: [] });
    await w.replace('c1', { name: 'c' });
    await w.deleteChain('c1');
    await w.toggle('c1');
    await w.runNow('c1');
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/workflow-chains',
      'GET /v1/workflow-chains/c1',
      'POST /v1/workflow-chains',
      'PUT /v1/workflow-chains/c1',
      'DELETE /v1/workflow-chains/c1',
      'POST /v1/workflow-chains/c1/toggle',
      'POST /v1/workflow-chains/c1/run-now',
    ]);
  });

  it('is attached to the client', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.workflows).toBeInstanceOf(WorkflowsResource);
  });
});
