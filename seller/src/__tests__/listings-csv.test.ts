import { describe, expect, it, vi } from 'vitest';
import { ListingsCsvResource, createClient } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('ListingsCsvResource', () => {
  it('reads the column catalogue', async () => {
    const { http, calls } = makeSpy();
    await new ListingsCsvResource(http).columns();
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/listings/csv/columns' });
  });

  it('exports with a filter and renamed columns', async () => {
    const { http, calls } = makeSpy();
    await new ListingsCsvResource(http).export({
      filter: { status: 'active' },
      columns: [{ key: 'ebay:price', header: 'eBay sale price' }],
    });
    expect(calls[0]).toMatchObject({
      method: 'POST',
      path: '/v1/listings/csv/export',
      body: { filter: { status: 'active' }, columns: [{ key: 'ebay:price', header: 'eBay sale price' }] },
    });
  });

  it('validates, then commits with an idempotency key', async () => {
    const { http, calls } = makeSpy();
    const r = new ListingsCsvResource(http);
    await r.validateImport({ csv: 'Id,Title\n' });
    await r.import({ csv: 'Id,Title\n', mapping: { Name: 'title' } }, { idempotencyKey: 'k1' });
    expect(calls[0]).toMatchObject({ method: 'POST', path: '/v1/listings/csv/import/validate' });
    expect(calls[1]).toMatchObject({
      method: 'POST',
      path: '/v1/listings/csv/import/commit',
      body: { csv: 'Id,Title\n', mapping: { Name: 'title' } },
      idempotencyKey: 'k1',
    });
  });

  it('replaces the presets with PUT', async () => {
    const { http, calls } = makeSpy();
    await new ListingsCsvResource(http).savePresets({ presets: [{ name: 'Books', columns: [{ key: 'id', header: 'Id' }] }] });
    expect(calls[0]).toMatchObject({ method: 'PUT', path: '/v1/listings/csv/presets' });
  });

  it('is on the client as listingsCsv', () => {
    expect(createClient({ pat: 'crossly_pat_test' }).listingsCsv).toBeInstanceOf(ListingsCsvResource);
  });
});
