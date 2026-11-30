/**
 * Vault Shares round 14 reads on the buyer client: GET only, their literal
 * paths, and a known scope for every method.
 */
import { describe, expect, it, vi } from 'vitest';
import { BUYER_SCOPES, createBuyerClient, SCOPE_BY_METHOD } from '../index.js';
import { VaultSharesPlusReads } from '../vault-shares-plus.js';

function stubFetch(body: unknown) {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const impl = vi.fn(async (url: URL | string, reqInit: RequestInit) => {
    calls.push({ url: String(url), init: reqInit });
    return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
  }) as unknown as typeof fetch;
  return { impl, calls };
}

describe('vaultMarkets (Vault Shares round 14)', () => {
  it('hits its buyer paths with GET only', async () => {
    const { impl, calls } = stubFetch({ data: [] });
    const v = createBuyerClient({ token: 'eyJhbGciOiJFZERTQSJ9.eyJzY29wZSI6ImJ1eWVyOm9yZGVyczpyZWFkIn0.c2ln', fetch: impl }).vaultMarkets;
    await v.shareDrops({ limit: 5 });
    await v.shareBaskets();
    await v.shareBasket('grails');
    await v.sharePriceHistory('s 1', { interval: '1w' });
    await v.sharePerks('s1');
    await v.shareAutoInvest();
    await v.shareGifts();
    expect(calls.every((c) => (c.init.method ?? 'GET') === 'GET')).toBe(true);
    expect(calls.map((c) => new URL(c.url).pathname.replace(/^\/api/, ''))).toEqual([
      '/v1/buyer/vault-markets/shares/drops',
      '/v1/buyer/vault-markets/shares/baskets',
      '/v1/buyer/vault-markets/shares/baskets/grails',
      '/v1/buyer/vault-markets/shares/series/s%201/history',
      '/v1/buyer/vault-markets/shares/series/s1/perks',
      '/v1/buyer/vault-markets/shares/auto-invest',
      '/v1/buyer/vault-markets/shares/gifts',
    ]);
  });

  it('declares a known scope for every method', () => {
    const methods = Object.getOwnPropertyNames(VaultSharesPlusReads.prototype).filter((m) => m !== 'constructor');
    expect(methods.length).toBe(7);
    for (const m of methods) {
      const scope = SCOPE_BY_METHOD[`vaultMarkets.${m}`];
      expect(scope, m).toBeDefined();
      expect(BUYER_SCOPES).toContain(scope);
    }
  });
});
