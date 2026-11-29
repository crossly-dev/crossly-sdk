/**
 * FundingResource — route shapes (Crossly Funding, api routes/v1/write/funding.ts).
 */
import { describe, expect, it, vi } from 'vitest';
import { createClient, FundingResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('FundingResource', () => {
  it('maps every verb', async () => {
    const { http, calls } = makeSpy();
    const r = new FundingResource(http);
    await r.offer();
    await r.apply({ requestedCents: 500_000, intendedUse: 'wholesale_inventory' }, { idempotencyKey: 'a1' });
    await r.line();
    await r.draws();
    await r.quoteDraw(20_000);
    await r.draw({ amountCents: 20_000, supplierName: 'Acme', invoiceRef: 'INV-1', acceptedAprBps: 1200, idempotencyKey: 'd1-key-xyz' });
    await r.repayments();
    await r.repay({ amountCents: 5_000, idempotencyKey: 'r1-key-xyz' });
    await r.setAutorepay(30);
    await r.statements('2026-10');
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/funding/offer',
      'POST /v1/funding/apply',
      'GET /v1/funding/line',
      'GET /v1/funding/draws',
      'POST /v1/funding/draws/quote',
      'POST /v1/funding/draws',
      'GET /v1/funding/repayments',
      'POST /v1/funding/repay',
      'PUT /v1/funding/autorepay',
      'GET /v1/funding/statements',
    ]);
    expect(calls[1]).toMatchObject({ idempotencyKey: 'a1' });
    expect(calls[5]).toMatchObject({ idempotencyKey: 'd1-key-xyz', body: { acceptedAprBps: 1200 } });
    expect(calls[8]).toMatchObject({ body: { pct: 30 } });
    expect(calls[9]).toMatchObject({ query: { month: '2026-10' } });
  });

  it('is attached to the client', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.funding).toBeInstanceOf(FundingResource);
  });
});
