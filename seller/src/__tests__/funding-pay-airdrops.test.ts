/**
 * FundingPayResource + LoyaltyAirdropsResource — route shapes (api routes/v1/write/funding-pay.ts and
 * routes/v1/write/loyalty-airdrops.ts), and both are on the client.
 */
import { describe, expect, it, vi } from 'vitest';
import { createClient, FundingPayResource, LoyaltyAirdropsResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('FundingPayResource', () => {
  it('maps every verb to its literal /v1 path', async () => {
    const { http, calls } = makeSpy();
    const r = new FundingPayResource(http);
    await r.spendable();
    await r.receipts({ limit: 10 });
    await r.shippingLabels({ amountCents: 2_500, idempotencyKey: 'topup-key-1' });
    await r.crosslyFees({ invoiceId: 'in_1' });
    await r.vaultFees({ vaultItemId: 'v-1', speed: 'expedited' });
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/funding/spendable',
      'GET /v1/funding/receipts',
      'POST /v1/funding/pay/shipping-labels',
      'POST /v1/funding/pay/crossly-fees',
      'POST /v1/funding/pay/vault-fees',
    ]);
    expect(calls[2].body).toEqual({ amountCents: 2_500, idempotencyKey: 'topup-key-1' });
  });
});

describe('LoyaltyAirdropsResource', () => {
  it('maps every verb to its literal /v1 path', async () => {
    const { http, calls } = makeSpy();
    const r = new LoyaltyAirdropsResource(http);
    await r.list({ status: 'queued' });
    await r.get('a-1');
    await r.prepare('a-1');
    await r.submit('a-1', '0xabc');
    await r.check('a-1');
    await r.cancel('a-1');
    await r.submit('a-2', ['sig1', 'sig2']);
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/loyalty/airdrops',
      'GET /v1/loyalty/airdrops/a-1',
      'POST /v1/loyalty/airdrops/a-1/prepare',
      'POST /v1/loyalty/airdrops/a-1/submit',
      'POST /v1/loyalty/airdrops/a-1/check',
      'POST /v1/loyalty/airdrops/a-1/cancel',
      'POST /v1/loyalty/airdrops/a-2/submit',
    ]);
    expect(calls[3].body).toEqual({ txHash: '0xabc' });
    expect(calls[6].body).toEqual({ signatures: ['sig1', 'sig2'] });
  });
});

describe('createClient', () => {
  it('exposes fundingPay and loyaltyAirdrops', () => {
    const c = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(c.fundingPay).toBeInstanceOf(FundingPayResource);
    expect(c.loyaltyAirdrops).toBeInstanceOf(LoyaltyAirdropsResource);
  });
});
