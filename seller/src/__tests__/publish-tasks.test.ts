import { describe, expect, it, vi } from 'vitest';
import { createClient, PublishTasksResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => { calls.push(opts); return {} as unknown; });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('PublishTasksResource', () => {
  it('maps each method onto its v1 route, url-encoding ids', async () => {
    const { http, calls } = makeSpy();
    const r = new PublishTasksResource(http);
    await r.list({ state: 'failed', limit: 20 });
    await r.retry({ taskIds: ['t1', 't2'] }, { idempotencyKey: 'idem-1' });
    await r.discard('task 1');

    expect(calls[0]).toMatchObject({
      method: 'GET',
      path: '/v1/listings/publish-tasks',
      query: { state: 'failed', limit: 20 },
    });
    expect(calls[1]).toMatchObject({
      method: 'POST',
      path: '/v1/listings/publish-tasks/retry',
      body: { taskIds: ['t1', 't2'] },
      idempotencyKey: 'idem-1',
    });
    expect(calls[2]).toMatchObject({ method: 'POST', path: '/v1/listings/publish-tasks/task%201/discard' });

    await r.getBulkJob('job 1');
    expect(calls[3]).toMatchObject({ method: 'GET', path: '/v1/bulk-jobs/job%201' });
  });

  it('is on the client as publishTasks', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.publishTasks).toBeInstanceOf(PublishTasksResource);
  });
});
