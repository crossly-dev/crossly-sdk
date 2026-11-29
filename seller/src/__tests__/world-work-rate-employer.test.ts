/** R-worlds-98: a public employee rates the employer over the SDK, on the literal v1 path. */
import { describe, expect, it, vi } from 'vitest';
import type { HttpClient } from '../client.js';
import { WorldWorkResource } from '../resources/world-staff.js';

describe('WorldWorkResource.rateEmployer', () => {
  it('POSTs the three scores and the comment to /v1/world/work/assignments/:id/rate-employer', async () => {
    const calls: Array<Record<string, unknown>> = [];
    const http = { request: vi.fn(async (opts) => { calls.push(opts); return {} as unknown; }) } as unknown as HttpClient;
    await new WorldWorkResource(http).rateEmployer('a/1', { paidOnTime: 5, accurate: 4, conduct: 5, comment: 'Great' });
    expect(calls).toEqual([{ method: 'POST', path: '/v1/world/work/assignments/a%2F1/rate-employer', body: { paidOnTime: 5, accurate: 4, conduct: 5, comment: 'Great' } }]);
  });
});
