/**
 * AccountBillingResource: a store's plan usage, invoices and upgrade (spec SC3; api routes/v1/{read,write}/billing.ts).
 */
import { describe, expect, it, vi } from 'vitest';
import { AccountBillingResource, AccountResource, createClient } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{
    method: string;
    path: string;
    body?: unknown;
    query?: unknown;
    idempotencyKey?: string;
    storefrontId?: string;
  }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

const STORE = '6f1d2c4e-8a0b-4c6d-9e2f-1a3b5c7d9e0f';

describe('AccountBillingResource', () => {
  it('maps every verb and sends the store as X-Storefront-Id, never in the query or body', async () => {
    const { http, calls } = makeSpy();
    const r = new AccountBillingResource(http);
    await r.listPlans();
    await r.listAppAllowances();
    await r.usage({ storefrontId: STORE });
    await r.invoices.list({ status: 'paid', from: '2026-01-01', to: '2026-06-30', min: 100, q: 'INV' }, { storefrontId: STORE });
    await r.upgradePlan({ tier: 'pro', interval: 'yearly', separate: true }, { idempotencyKey: 'u1', storefrontId: STORE });
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/billing/plans',
      'GET /v1/billing/app-allowances',
      'GET /v1/billing/usage',
      'GET /v1/billing/invoices',
      'POST /v1/billing/upgrade',
    ]);
    expect(calls[2]).toMatchObject({ storefrontId: STORE });
    expect(calls[3]).toMatchObject({
      storefrontId: STORE,
      query: { status: 'paid', from: '2026-01-01', to: '2026-06-30', min: 100, q: 'INV' },
    });
    expect(calls[3]!.query).not.toHaveProperty('storefrontId');
    expect(calls[4]).toMatchObject({
      idempotencyKey: 'u1',
      storefrontId: STORE,
      body: { tier: 'pro', interval: 'yearly', separate: true },
    });
  });

  it('reads and sets the usage policy of the named store', async () => {
    const { http, calls } = makeSpy();
    const r = new AccountBillingResource(http);
    await r.usagePolicy({ storefrontId: STORE });
    await r.setUsagePolicy({ atLimit: 'pause_low_priority' }, { storefrontId: STORE });
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/billing/usage-policy',
      'PUT /v1/billing/usage-policy',
    ]);
    expect(calls[1]).toMatchObject({ storefrontId: STORE, body: { atLimit: 'pause_low_priority' } });
  });

  it('leaves the store to the client default when none is named', async () => {
    const { http, calls } = makeSpy();
    await new AccountBillingResource(http).usage();
    expect(calls[0]!.storefrontId).toBeUndefined();
  });

  it('pages on the cursor', async () => {
    const { http, calls } = makeSpy();
    await new AccountBillingResource(http).listInvoices({ cursor: 'abc', limit: 10 });
    expect(calls[0]).toMatchObject({ query: { cursor: 'abc', limit: 10 } });
  });

  it('keeps the account-level aliases on the same routes', async () => {
    const { http, calls } = makeSpy();
    const account = new AccountResource(http);
    expect(account.billing).toBeInstanceOf(AccountBillingResource);
    await account.listPlans();
    await account.upgradePlan({ tier: 'starter' }, { storefrontId: STORE });
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual(['GET /v1/billing/plans', 'POST /v1/billing/upgrade']);
    expect(calls[1]).toMatchObject({ storefrontId: STORE });
  });

  it('is attached to the client', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.account.billing).toBeInstanceOf(AccountBillingResource);
  });
});
