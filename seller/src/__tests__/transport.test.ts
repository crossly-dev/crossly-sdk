/**
 * The transport core both SDKs bundle (src/transport; the buyer SDK carries a
 * byte-identical copy). The seller client's own behaviour is covered in
 * client.test.ts; this pins the pieces it is built from.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CrosslyAPIError, CrosslyConfigError } from '../errors.js';
import {
  buildRequestUrl,
  CrosslyApiErrorBase,
  CrosslyConfigErrorBase,
  defaultBaseUrlFor,
  errorPayloadOf,
  looksLikeAccessTokenJwt,
  PRODUCTION_BASE_URL,
  resolveBaseUrl,
  retryAfterSecondsOf,
  SANDBOX_BASE_URL,
  sendJson,
} from '../transport/index.js';

afterEach(() => {
  vi.useRealTimers();
});

describe('looksLikeAccessTokenJwt', () => {
  it('accepts three base64url parts with a JSON header, nothing else', () => {
    expect(looksLikeAccessTokenJwt('eyJhbGciOiJSUzI1NiJ9.eyJhdWQiOiJ4In0.c2ln')).toBe(true);
    expect(looksLikeAccessTokenJwt('eyJonly.two')).toBe(false);
    expect(looksLikeAccessTokenJwt('crossly_oat_abc')).toBe(false);
    expect(looksLikeAccessTokenJwt('eyJa.b.c d')).toBe(false);
  });
});

describe('base URL', () => {
  it('routes every token to production (the sandbox runs there; SANDBOX_BASE_URL is the production base)', () => {
    expect(SANDBOX_BASE_URL).toBe(PRODUCTION_BASE_URL);
    expect(defaultBaseUrlFor('crossly_pat_test_abc')).toBe(PRODUCTION_BASE_URL);
    expect(defaultBaseUrlFor('crossly_oat_test_abc')).toBe(PRODUCTION_BASE_URL);
    expect(defaultBaseUrlFor('crossly_pat_live_abc')).toBe(PRODUCTION_BASE_URL);
    expect(defaultBaseUrlFor('eyJa.b.c')).toBe(PRODUCTION_BASE_URL);
  });

  it('prefers the configured base and strips one trailing slash', () => {
    expect(resolveBaseUrl('https://x.test/api/', PRODUCTION_BASE_URL)).toBe('https://x.test/api');
    expect(resolveBaseUrl(undefined, PRODUCTION_BASE_URL)).toBe('https://crossly.net/api');
  });
});

describe('retryAfterSecondsOf', () => {
  it('reads delta-seconds', () => {
    expect(retryAfterSecondsOf('30')).toBe(30);
    expect(retryAfterSecondsOf(' 1.5 ')).toBe(1.5);
  });

  it('reads an HTTP date as seconds from now, never negative', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    expect(retryAfterSecondsOf('Thu, 01 Jan 2026 00:00:10 GMT')).toBe(10);
    expect(retryAfterSecondsOf('Wed, 31 Dec 2025 23:59:00 GMT')).toBe(0);
  });

  it('is undefined for a missing or unreadable header', () => {
    expect(retryAfterSecondsOf(null)).toBeUndefined();
    expect(retryAfterSecondsOf('')).toBeUndefined();
    expect(retryAfterSecondsOf('soon')).toBeUndefined();
  });
});

describe('errorPayloadOf', () => {
  it('takes the envelope when present', () => {
    expect(errorPayloadOf(409, 'Conflict', { error: { code: 'conflict', message: 'dup', details: { a: 1 } } })).toEqual(
      { code: 'conflict', message: 'dup', details: { a: 1 } },
    );
  });

  it('falls back to the status for a body without one', () => {
    expect(errorPayloadOf(502, 'Bad Gateway', '<html>')).toEqual({
      code: 'http_502',
      message: 'Bad Gateway',
      details: undefined,
    });
  });
});

describe('buildRequestUrl', () => {
  it('drops empty values and repeats array keys', () => {
    const url = buildRequestUrl('https://x.test/api', '/v1/items', {
      a: 1,
      b: '',
      c: null,
      d: undefined,
      t: ['x', 'y'],
    });
    expect(url.pathname).toBe('/api/v1/items');
    expect(url.searchParams.get('a')).toBe('1');
    expect(url.searchParams.has('b')).toBe(false);
    expect(url.searchParams.has('c')).toBe(false);
    expect(url.searchParams.has('d')).toBe(false);
    expect(url.searchParams.getAll('t')).toEqual(['x', 'y']);
  });
});

describe('sendJson', () => {
  const toError = (
    status: number,
    payload: { code: string; message: string; details?: unknown },
    body: unknown,
    ra?: number,
  ) => new CrosslyAPIError(status, payload, body, ra);

  it('sends JSON with a Content-Type only when there is a body', async () => {
    const fetchImpl = vi.fn(async () => new Response('{"ok":true}', { status: 200 })) as unknown as typeof fetch;
    const out = await sendJson({
      fetchImpl,
      url: new URL('https://x.test/a'),
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: { x: 1 },
      timeoutMs: 1000,
      toError,
    });
    expect(out).toEqual({ ok: true });
    const init = (fetchImpl as unknown as ReturnType<typeof vi.fn>).mock.calls[0]![1] as RequestInit;
    expect(init.body).toBe('{"x":1}');
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/json');

    await sendJson({
      fetchImpl,
      url: new URL('https://x.test/a'),
      method: 'GET',
      headers: {},
      timeoutMs: 1000,
      toError,
    });
    const getInit = (fetchImpl as unknown as ReturnType<typeof vi.fn>).mock.calls[1]![1] as RequestInit;
    expect(getInit.body).toBeUndefined();
    expect((getInit.headers as Record<string, string>)['Content-Type']).toBeUndefined();
  });

  it('returns undefined on 204 and raw text for a non-JSON 2xx', async () => {
    const noContent = vi.fn(async () => new Response(null, { status: 204 })) as unknown as typeof fetch;
    const text = vi.fn(async () => new Response('plain', { status: 200 })) as unknown as typeof fetch;
    const base = { url: new URL('https://x.test/a'), method: 'GET', headers: {}, timeoutMs: 1000, toError };
    expect(await sendJson({ ...base, fetchImpl: noContent })).toBeUndefined();
    expect(await sendJson({ ...base, fetchImpl: text })).toBe('plain');
  });

  it('throws through the factory with the envelope and Retry-After', async () => {
    const fetchImpl = vi.fn(
      async () =>
        new Response(JSON.stringify({ error: { code: 'rate_limited', message: 'Slow down' } }), {
          status: 429,
          headers: { 'retry-after': '12' },
        }),
    ) as unknown as typeof fetch;
    const err = await sendJson({
      fetchImpl,
      url: new URL('https://x.test/a'),
      method: 'GET',
      headers: {},
      timeoutMs: 1000,
      toError,
    }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(CrosslyAPIError);
    expect(err).toBeInstanceOf(CrosslyApiErrorBase);
    expect(err).toMatchObject({ status: 429, code: 'rate_limited', message: 'Slow down', retryAfterSeconds: 12 });
  });

  it('aborts when the caller signal is already aborted', async () => {
    const fetchImpl = vi.fn(async (_u: unknown, init: RequestInit) => {
      expect(init.signal?.aborted).toBe(true);
      throw new Error('aborted');
    }) as unknown as typeof fetch;
    const ctrl = new AbortController();
    ctrl.abort(new Error('stop'));
    await expect(
      sendJson({
        fetchImpl,
        url: new URL('https://x.test/a'),
        method: 'GET',
        headers: {},
        timeoutMs: 1000,
        signal: ctrl.signal,
        toError,
      }),
    ).rejects.toThrow('aborted');
  });
});

describe('error classes', () => {
  it('keep their own names on the shared bases', () => {
    const api = new CrosslyAPIError(400, { code: 'bad', message: 'nope' });
    expect(api.name).toBe('CrosslyAPIError');
    expect(api).toBeInstanceOf(Error);
    expect(api).toBeInstanceOf(CrosslyApiErrorBase);
    expect(api.retryAfterSeconds).toBeUndefined();

    const cfg = new CrosslyConfigError('missing');
    expect(cfg.name).toBe('CrosslyConfigError');
    expect(cfg).toBeInstanceOf(CrosslyConfigErrorBase);
    expect(cfg).not.toBeInstanceOf(CrosslyApiErrorBase);
  });
});
