import { describe, expect, it, vi } from 'vitest';

import type { HttpClient } from '../client.js';
import { OrdersResource } from '../index.js';

describe('orders.printStation (audit4 D6)', () => {
  it('prints a label and reads the scale over /v1', async () => {
    const calls: unknown[] = [];
    const http = { request: vi.fn(async (o: unknown) => (calls.push(o), {})) } as unknown as HttpClient;
    const station = new OrdersResource(http).printStation;
    await station.printLabel('o/1', { reprint: true, size: 'letter' }, { idempotencyKey: 'k1' });
    await station.readScale({ agentId: 'a1' });
    expect(calls).toEqual([
      { method: 'POST', path: '/v1/orders/o%2F1/label/print', body: { reprint: true, size: 'letter' }, idempotencyKey: 'k1' },
      { method: 'GET', path: '/v1/devices/scale', query: { agentId: 'a1' } },
    ]);
  });
});
