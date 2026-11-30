import { describe, expect, it, vi } from 'vitest';
import { createClient, InventoryLabelsResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('InventoryLabelsResource', () => {
  it('maps print onto POST /v1/inventory/labels/print with the body and idempotency key', async () => {
    const { http, calls } = makeSpy();
    const body = { itemIds: ['i1'], template: 'sku_barcode_2x1' as const, fields: ['sku' as const], pdfOnly: true };
    await new InventoryLabelsResource(http).print(body, { idempotencyKey: 'k1' });
    expect(calls[0]).toMatchObject({ method: 'POST', path: '/v1/inventory/labels/print', body, idempotencyKey: 'k1' });
  });

  it('reads and writes the label defaults', async () => {
    const { http, calls } = makeSpy();
    const r = new InventoryLabelsResource(http);
    await r.getSettings();
    await r.updateSettings({ template: 'bin_4x6' });
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/inventory/labels/print-settings' });
    expect(calls[1]).toMatchObject({ method: 'PUT', path: '/v1/inventory/labels/print-settings', body: { template: 'bin_4x6' } });
  });

  it('is on the client as inventoryLabels', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.inventoryLabels).toBeInstanceOf(InventoryLabelsResource);
  });
});
