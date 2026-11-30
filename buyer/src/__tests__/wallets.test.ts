/**
 * `wallets.perks()` — the perks a buyer's wallets unlock (spec CW5). A GET on the literal v1 path, and the method
 * names its own scope so a caller can check its token first.
 */
import { describe, it, expect, vi } from 'vitest';
import { createBuyerClient, SCOPE_BY_METHOD, BUYER_SCOPES } from '../index.js';

const TOKEN = 'eyJhbGciOiJFZERTQSJ9.eyJzY29wZSI6ImJ1eWVyOm9yZGVyczpyZWFkIn0.c2ln';

describe('wallets', () => {
  it('reads GET /api/v1/buyer/wallet/perks', async () => {
    const calls: Array<{ url: string; init: RequestInit }> = [];
    const impl = vi.fn(async (url: URL | string, init: RequestInit) => {
      calls.push({ url: String(url), init });
      const perk = { kind: 'deal', sellerUserId: 's1', storefrontId: 'st1', chain: 'base', contract: '0xabc', collectionName: 'Grails', percentOffBps: 1000 };
      return new Response(JSON.stringify({ data: [perk] }), { status: 200, headers: { 'content-type': 'application/json' } });
    }) as unknown as typeof fetch;
    const r = await createBuyerClient({ token: TOKEN, fetch: impl }).wallets.perks();
    expect(calls).toHaveLength(1);
    expect(calls[0].init.method).toBe('GET');
    expect(new URL(calls[0].url).pathname).toBe('/api/v1/buyer/wallet/perks');
    expect(r.data[0].percentOffBps).toBe(1000);
  });

  it('maps the method to buyer:wallet:read, a known scope', () => {
    expect(SCOPE_BY_METHOD['wallets.perks']).toBe('buyer:wallet:read');
    expect(BUYER_SCOPES).toContain('buyer:wallet:read');
  });
});
