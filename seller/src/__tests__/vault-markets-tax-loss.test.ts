/**
 * VaultMarketsTaxLossResource reads its literal v1 path.
 */
import { describe, expect, it, vi } from 'vitest';
import { VaultMarketsTaxLossResource } from '../resources/vault-markets-tax-loss.js';
import type { HttpClient } from '../client.js';

describe('VaultMarketsTaxLossResource', () => {
  it('maps suggestions() to GET /v1/vault-markets/tax/loss-suggestions', async () => {
    const calls: Array<{ method: string; path: string }> = [];
    const http = { request: vi.fn(async (opts) => { calls.push(opts); return {} as unknown; }) } as unknown as HttpClient;
    await new VaultMarketsTaxLossResource(http).suggestions();
    expect(calls).toEqual([{ method: 'GET', path: '/v1/vault-markets/tax/loss-suggestions' }]);
  });

  it('maps the round-13 product tax lots to their literal v1 paths', async () => {
    const calls: Array<{ method: string; path: string; query?: unknown }> = [];
    const http = { request: vi.fn(async (opts) => { calls.push(opts); return {} as unknown; }) } as unknown as HttpClient;
    const r = new VaultMarketsTaxLossResource(http);
    await r.optionsLots(2026);
    await r.sharesLots();
    await r.predictionResults(2025);
    expect(calls).toEqual([
      { method: 'GET', path: '/v1/vault-markets/tax/options', query: { year: 2026 } },
      { method: 'GET', path: '/v1/vault-markets/tax/shares', query: undefined },
      { method: 'GET', path: '/v1/vault-markets/tax/predictions', query: { year: 2025 } },
    ]);
  });
});
