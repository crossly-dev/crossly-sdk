/**
 * `passports` — verify an item by its passport code, claim it as its new owner (docs/PASSPORTS.md §6.4).
 */
import { describe, it, expect, vi } from 'vitest';
import { createBuyerClient, SCOPE_BY_METHOD, BUYER_SCOPES } from '../index.js';

const TOKEN = 'eyJhbGciOiJFZERTQSJ9.eyJzY29wZSI6ImJ1eWVyOm9yZGVyczpyZWFkIn0.c2ln';

function stubFetch(body: unknown) {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const impl = vi.fn(async (url: URL | string, reqInit: RequestInit) => {
    calls.push({ url: String(url), init: reqInit });
    return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
  }) as unknown as typeof fetch;
  return { impl, calls };
}

describe('passports', () => {
  it('reads a passport by code, with the tag uid when given', async () => {
    const { impl, calls } = stubFetch({ data: {} });
    const p = createBuyerClient({ token: TOKEN, fetch: impl }).passports;
    await p.get('AB12CD34');
    await p.get('AB 12', { uid: '04A1B2C3D4E5F6' });
    expect(calls[0]!.url).toContain('/v1/buyer/passports/AB12CD34');
    expect(calls[0]!.url).not.toContain('uid=');
    expect(calls[1]!.url).toContain('/v1/buyer/passports/AB%2012');
    expect(calls[1]!.url).toContain('uid=04A1B2C3D4E5F6');
    expect(calls.every((c) => (c.init.method ?? 'GET') === 'GET')).toBe(true);
  });

  it('claims with a transfer code', async () => {
    const { impl, calls } = stubFetch({ data: {} });
    await createBuyerClient({ token: TOKEN, fetch: impl }).passports.claim('AB12CD34', { transferCode: 'K7Q2M9XP' });
    expect(calls[0]!.url).toContain('/v1/buyer/passports/AB12CD34/claim');
    expect(calls[0]!.init.method).toBe('POST');
    expect(JSON.parse(String(calls[0]!.init.body))).toEqual({ transferCode: 'K7Q2M9XP' });
  });

  it('names a known scope for each method', () => {
    expect(BUYER_SCOPES).toContain(SCOPE_BY_METHOD['passports.get']);
    expect(BUYER_SCOPES).toContain(SCOPE_BY_METHOD['passports.claim']);
  });
});
