/** developerApps.health(appId) reads GET /v1/developer/apps/:appId/health (apps:read). */
import { describe, expect, it, vi } from 'vitest';

import type { HttpClient } from '../client.js';
import { createClient } from '../index.js';
import { DeveloperAppsResource } from '../resources/open-platform.js';

describe('DeveloperAppsResource.health', () => {
  it('GETs the app health, url-encoded', async () => {
    const calls: Array<{ method: string; path: string }> = [];
    const http = {
      request: vi.fn(async (opts) => {
        calls.push(opts);
        return { data: {} } as unknown;
      }),
    } as unknown as HttpClient;
    await new DeveloperAppsResource(http).health('app 1');
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/developer/apps/app%201/health' });
  });

  it('is on the client', () => {
    expect(typeof createClient({ pat: 'crossly_pat_test' }).developerApps.health).toBe('function');
  });
});
