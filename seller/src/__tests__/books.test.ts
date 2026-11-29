/**
 * BooksResource: route shapes (api routes/v1/read/books.ts, write/books.ts).
 */
import { describe, expect, it, vi } from 'vitest';

import type { HttpClient } from '../client.js';
import {
  Books1099kResource,
  BooksExpensesResource,
  BooksResource,
  BooksTaxProfileResource,
  createClient,
  TaxResource,
} from '../index.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: Record<string, unknown>; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('BooksResource', () => {
  it('is reachable as crossly.books', () => {
    expect(createClient({ pat: 'crossly_pat_test', fetch: vi.fn() }).books).toBeInstanceOf(BooksResource);
  });

  it('composes expenses, form1099k and taxProfile', () => {
    const { http } = makeSpy();
    const b = new BooksResource(http);
    expect(b.expenses).toBeInstanceOf(BooksExpensesResource);
    expect(b.form1099k).toBeInstanceOf(Books1099kResource);
    expect(b.taxProfile).toBeInstanceOf(BooksTaxProfileResource);
  });

  it('maps every verb', async () => {
    const { http, calls } = makeSpy();
    const b = new BooksResource(http);
    await b.get({ year: 2026, period: 'q3' });
    await b.transactions({ status: 'refunded', platform: 'ebay' });
    await b.expenses.list({ category: 'postage' });
    await b.expenses.create({ date: '2026-03-04', amountCents: 1999, category: 'supplies' }, { idempotencyKey: 'e1' });
    await b.expenses.update('x 1', { amountCents: 2500 }, { idempotencyKey: 'e2' });
    await b.expenses.delete('x1', { idempotencyKey: 'e3' });
    await b.form1099k.get({ year: 2025 });
    await b.form1099k.put({ year: 2025, platform: 'ebay', grossReportedCents: 2_100_000 }, { idempotencyKey: 'k1' });
    await b.taxProfile.get();
    await b.taxProfile.put({ timezone: 'America/Chicago' }, { idempotencyKey: 't1' });
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/books',
      'GET /v1/books/transactions',
      'GET /v1/books/expenses',
      'POST /v1/books/expenses',
      'PATCH /v1/books/expenses/x%201',
      'DELETE /v1/books/expenses/x1',
      'GET /v1/books/1099k',
      'PUT /v1/books/1099k',
      'GET /v1/books/tax-profile',
      'PUT /v1/books/tax-profile',
    ]);
    expect(calls[0]!.query).toEqual({ year: 2026, period: 'q3' });
    expect(calls[3]!.body).toEqual({ date: '2026-03-04', amountCents: 1999, category: 'supplies' });
    expect(calls.filter((c) => c.method !== 'GET').map((c) => c.idempotencyKey)).toEqual(['e1', 'e2', 'e3', 'k1', 't1']);
  });
});

describe('TaxResource.mileage', () => {
  it('passes the inclusive from/to range with year and paging to /v1/mileage', async () => {
    const { http, calls } = makeSpy();
    await new TaxResource(http).mileage({ year: 2026, from: '2026-07-01', to: '2026-09-30', limit: 200 });
    expect(calls).toEqual([
      { method: 'GET', path: '/v1/mileage', query: { year: 2026, from: '2026-07-01', to: '2026-09-30', limit: 200 } },
    ]);
  });
});
