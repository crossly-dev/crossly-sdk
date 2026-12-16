import { describe, expect, it, vi } from 'vitest';

import { createClient, defaultBaseUrlFor, SANDBOX_BASE_URL } from '../index.js';

/**
 * One Crossly: the separate sandbox host was retired and a `_test_` token acts on its sandbox seller on
 * production (packages/api-kit/src/lib/crossly-env.ts), so every token goes to https://crossly.net/api.
 */
describe('defaultBaseUrlFor', () => {
  it('sends a test token to production too (SANDBOX_BASE_URL is kept, as the production base)', () => {
    expect(SANDBOX_BASE_URL).toBe('https://crossly.net/api');
    expect(defaultBaseUrlFor('crossly_pat_test_abcd1234_' + 'x'.repeat(32))).toBe('https://crossly.net/api');
    expect(defaultBaseUrlFor('crossly_oat_test_abcd1234_' + 'x'.repeat(32))).toBe('https://crossly.net/api');
  });

  it('sends a live token to production', () => {
    expect(defaultBaseUrlFor('crossly_pat_live_abcd1234_' + 'x'.repeat(32))).toBe('https://crossly.net/api');
  });

  it('is what the client calls when no baseUrl is given, and an explicit baseUrl wins', async () => {
    const fetchImpl = vi.fn(
      async () =>
        new Response(JSON.stringify({ data: [] }), { status: 200, headers: { 'content-type': 'application/json' } }),
    );
    const token = 'crossly_pat_test_abcd1234_' + 'x'.repeat(32);
    await createClient({ pat: token, fetch: fetchImpl as unknown as typeof fetch }).inventory.list();
    expect(String((fetchImpl.mock.calls[0] as unknown[])[0])).toMatch(/^https:\/\/crossly\.net\/api\/v1\/inventory/);

    const local = vi.fn(
      async () =>
        new Response(JSON.stringify({ data: [] }), { status: 200, headers: { 'content-type': 'application/json' } }),
    );
    await createClient({
      pat: token,
      baseUrl: 'http://localhost:3001/api',
      fetch: local as unknown as typeof fetch,
    }).inventory.list();
    expect(String((local.mock.calls[0] as unknown[])[0])).toMatch(/^http:\/\/localhost:3001\/api\/v1\/inventory/);
  });
});
