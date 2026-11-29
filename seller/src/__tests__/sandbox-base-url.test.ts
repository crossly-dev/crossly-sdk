import { describe, expect, it, vi } from 'vitest';
import { SANDBOX_BASE_URL, createClient, defaultBaseUrlFor } from '../index.js';

/**
 * Production refuses `_test_` tokens and the sandbox refuses `_live_` ones
 * (packages/api/src/lib/crossly-env.ts), so the token decides the only base
 * URL that can work.
 */
describe('defaultBaseUrlFor', () => {
  it('sends a test token to the sandbox', () => {
    expect(defaultBaseUrlFor('crossly_pat_test_abcd1234_' + 'x'.repeat(32))).toBe(SANDBOX_BASE_URL);
    expect(defaultBaseUrlFor('crossly_oat_test_abcd1234_' + 'x'.repeat(32))).toBe(SANDBOX_BASE_URL);
  });

  it('sends a live token to production', () => {
    expect(defaultBaseUrlFor('crossly_pat_live_abcd1234_' + 'x'.repeat(32))).toBe('https://crossly.net/api');
  });

  it('is what the client calls when no baseUrl is given, and an explicit baseUrl wins', async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ data: [] }), { status: 200, headers: { 'content-type': 'application/json' } }));
    const token = 'crossly_pat_test_abcd1234_' + 'x'.repeat(32);
    await createClient({ pat: token, fetch: fetchImpl as unknown as typeof fetch }).inventory.list();
    expect(String((fetchImpl.mock.calls[0] as unknown[])[0])).toMatch(/^https:\/\/sandbox\.crossly\.net\/api\/v1\/inventory/);

    const local = vi.fn(async () => new Response(JSON.stringify({ data: [] }), { status: 200, headers: { 'content-type': 'application/json' } }));
    await createClient({ pat: token, baseUrl: 'http://localhost:3001/api', fetch: local as unknown as typeof fetch }).inventory.list();
    expect(String((local.mock.calls[0] as unknown[])[0])).toMatch(/^http:\/\/localhost:3001\/api\/v1\/inventory/);
  });
});
