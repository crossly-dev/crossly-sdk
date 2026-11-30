import { describe, expect, it, vi } from 'vitest';

import type { HttpClient } from '../client.js';
import { DevicesResource } from '../index.js';

describe('DevicesResource.overview', () => {
  it('reads GET /v1/devices/overview', async () => {
    const calls: Array<{ method: string; path: string }> = [];
    const request = vi.fn(async (opts) => {
      calls.push(opts);
      return {} as unknown;
    });
    await new DevicesResource({ request } as unknown as HttpClient).overview();
    expect(calls).toEqual([{ method: 'GET', path: '/v1/devices/overview' }]);
  });
});
