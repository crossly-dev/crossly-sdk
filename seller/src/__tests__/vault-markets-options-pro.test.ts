/**
 * VaultMarketsOptionsProResource (round 14 options) hits its literal v1 paths, ids encoded.
 */
import { describe, expect, it, vi } from 'vitest';

import type { HttpClient } from '../client.js';
import { VaultMarketsOptionsProResource } from '../resources/vault-markets-options-pro.js';

describe('VaultMarketsOptionsProResource', () => {
  it('maps every verb to its route', async () => {
    const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
    const http = {
      request: vi.fn(async (opts) => {
        calls.push(opts);
        return {} as unknown;
      }),
    } as unknown as HttpClient;
    const r = new VaultMarketsOptionsProResource(http);
    const combo = {
      strategy: 'vertical' as const,
      legs: [
        { contractId: 'a', side: 'buy' as const },
        { contractId: 'b', side: 'sell' as const },
      ],
      quantity: 1,
      limitNetCents: 350,
    };
    await r.strategies();
    await r.previewStrategy({ underlying: 'ix', kind: 'iron_condor', strikes: [1, 2, 3, 4], expiries: ['2026-11-20'] });
    await r.placeCombo(combo, { idempotencyKey: 'k1' });
    await r.combos({ status: 'all' });
    await r.cancelCombo('c/1');
    await r.comboBook({ key: 'a:B1|b:S1' });
    await r.openComboRfq(combo);
    await r.comboRfqs();
    await r.comboRfqInbox();
    await r.comboRfq('r1');
    await r.respondComboRfq('r1', { priceCents: -120 });
    await r.acceptComboRfq('r1', { responseId: 'x' });
    await r.cancelComboRfq('r1');
    await r.withdrawComboRfqResponse('x/1');
    await r.analytics('a:b/c', { expiry: '2026-11-20' });
    await r.risk({ priceShift: 0.1, book: 'practice' });
    await r.roll({ fromContractId: 'a', toContractId: 'b', limitNetCents: -50 });
    await r.autoClose();
    await r.setAutoClose({ enabled: true, minutesBefore: 120 });
    await r.notices({ limit: 5 });
    await r.placePracticeCombo(combo);
    await r.practiceCombos();
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/vault-markets/options/strategies',
      'POST /v1/vault-markets/options/strategies/preview',
      'POST /v1/vault-markets/options/combos',
      'GET /v1/vault-markets/options/combos',
      'POST /v1/vault-markets/options/combos/c%2F1/cancel',
      'GET /v1/vault-markets/options/combos/book',
      'POST /v1/vault-markets/options/combos/rfq',
      'GET /v1/vault-markets/options/combos/rfq',
      'GET /v1/vault-markets/options/combos/rfq/inbox',
      'GET /v1/vault-markets/options/combos/rfq/r1',
      'POST /v1/vault-markets/options/combos/rfq/r1/respond',
      'POST /v1/vault-markets/options/combos/rfq/r1/accept',
      'POST /v1/vault-markets/options/combos/rfq/r1/cancel',
      'POST /v1/vault-markets/options/combos/rfq/responses/x%2F1/withdraw',
      'GET /v1/vault-markets/options/analytics/a%3Ab%2Fc',
      'GET /v1/vault-markets/options/risk',
      'POST /v1/vault-markets/options/roll',
      'GET /v1/vault-markets/options/auto-close',
      'PUT /v1/vault-markets/options/auto-close',
      'GET /v1/vault-markets/options/notices',
      'POST /v1/vault-markets/options/practice/combos',
      'GET /v1/vault-markets/options/practice/combos',
    ]);
    expect(calls[2]!.idempotencyKey).toBe('k1');
    expect(calls[15]!.query).toEqual({ priceShift: 0.1, book: 'practice' });
  });
});
