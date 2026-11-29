import { describe, expect, it, vi } from 'vitest';
import { createClient, WorkAssignmentResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('WorkAssignmentResource', () => {
  it('route shapes', async () => {
    const { http, calls } = makeSpy();
    const r = new WorkAssignmentResource(http);
    await r.members();
    await r.assign('listing', 'l1', 'm1', { idempotencyKey: 'i1' });
    await r.assign('return', 'r1', null);
    await r.bulkAssign('order', { ids: ['o1', 'o2'], roundRobin: ['m1', 'm2'] }, { idempotencyKey: 'i2' });
    await r.bulkAssign('inventory_item', { ids: ['i1'], assigneeMemberId: null });

    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/assignees' });
    expect(calls[1]).toMatchObject({ method: 'PATCH', path: '/v1/listings/l1/assignee', body: { assigneeMemberId: 'm1' }, idempotencyKey: 'i1' });
    expect(calls[2]).toMatchObject({ method: 'PATCH', path: '/v1/returns/r1/assignee', body: { assigneeMemberId: null } });
    expect(calls[3]).toMatchObject({
      method: 'PATCH',
      path: '/v1/orders/assignee',
      body: { ids: ['o1', 'o2'], roundRobin: ['m1', 'm2'] },
      idempotencyKey: 'i2',
    });
    expect(calls[4]).toMatchObject({ method: 'PATCH', path: '/v1/inventory/assignee', body: { ids: ['i1'], assigneeMemberId: null } });
  });

  it('is attached to the client', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.workAssignment).toBeInstanceOf(WorkAssignmentResource);
  });
});
