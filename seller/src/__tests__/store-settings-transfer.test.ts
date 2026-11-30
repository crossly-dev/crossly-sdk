/**
 * StoreSettingsCopyResource's settings-file methods: route shapes (api-v1 routes/v1/write/store-settings-transfer.ts).
 */
import { describe, expect, it, vi } from 'vitest';

import type { HttpClient } from '../client.js';
import { StoreSettingsCopyResource } from '../index.js';

function makeSpy() {
  const calls: unknown[] = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

const document = { format: 'crossly.store-settings' as const, version: 1, exportedAt: '', store: { name: 'A' }, families: {} };

describe('StoreSettingsCopyResource settings files', () => {
  it('exports every group, or the ones named', async () => {
    const { http, calls } = makeSpy();
    const r = new StoreSettingsCopyResource(http);
    await r.exportSettings('s1');
    await r.exportSettings('s1', ['shipping', 'policies']);
    expect(calls).toEqual([
      { method: 'GET', path: '/v1/store-settings/export', query: { storefrontId: 's1', families: 'all' } },
      { method: 'GET', path: '/v1/store-settings/export', query: { storefrontId: 's1', families: 'shipping,policies' } },
    ]);
  });

  it('previews and imports a file', async () => {
    const { http, calls } = makeSpy();
    const r = new StoreSettingsCopyResource(http);
    await r.previewImport({ storefrontId: 's2', document });
    await r.importSettings({ storefrontId: 's2', document, mode: 'replace' }, { idempotencyKey: 'k' });
    expect(calls).toEqual([
      { method: 'POST', path: '/v1/store-settings/import/preview', body: { storefrontId: 's2', document } },
      {
        method: 'POST',
        path: '/v1/store-settings/import',
        body: { storefrontId: 's2', document, mode: 'replace' },
        idempotencyKey: 'k',
      },
    ]);
  });
});
