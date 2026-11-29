/**
 * FundingControlsResource — route shapes (api routes/v1/write/funding-controls.ts).
 */
import { describe, expect, it, vi } from 'vitest';
import { createClient, FundingControlsResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('FundingControlsResource', () => {
  it('maps every verb to its literal /v1 path', async () => {
    const { http, calls } = makeSpy();
    const r = new FundingControlsResource(http);
    await r.pool();
    await r.get();
    await r.update({ twoPersonRule: true, approvalThresholdCents: 100_000 });
    await r.setMemberLimit('m-1', { limitCents: 50_000, period: 'month' });
    await r.removeMemberLimit('m-1');
    await r.requestDraw({ cents: 20_000, use: 'shipping_labels', acceptedAprBps: 1200, idempotencyKey: 'draw-key-1' });
    await r.getDraw('d-1');
    await r.approvals();
    await r.approve('d-1', 'ok');
    await r.reject('d-2');
    await r.stakeView();
    await r.stake({ baseUnits: '1000000000', acceptedDisclosure: true, idempotencyKey: 'stake-key-1' });
    await r.unstake({ shares: '1000000000', idempotencyKey: 'unstake-key-1' });
    await r.cancelUnstake('u-1');
    await r.joinStakingWaitlist();
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/funding/pool',
      'GET /v1/funding/controls',
      'PUT /v1/funding/controls',
      'PUT /v1/funding/members/m-1',
      'DELETE /v1/funding/members/m-1',
      'POST /v1/funding/draws/use',
      'GET /v1/funding/draws/d-1',
      'GET /v1/funding/approvals',
      'POST /v1/funding/draws/d-1/approve',
      'POST /v1/funding/draws/d-2/reject',
      'GET /v1/funding/pool/stake',
      'POST /v1/funding/pool/stake',
      'POST /v1/funding/pool/unstake',
      'POST /v1/funding/pool/unstake/u-1/cancel',
      'POST /v1/funding/pool/waitlist',
    ]);
  });

  it('is on the client', () => {
    expect(createClient({ pat: 'crossly_pat_test' }).fundingControls).toBeInstanceOf(FundingControlsResource);
  });
});
